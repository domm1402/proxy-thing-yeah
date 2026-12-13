const MAX_BYTES = 512 * 1024;

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Expose-Headers": "X-Upstream-Status, X-Upstream-Type",
    "Cache-Control": "no-store",
    ...extra
  };
}

function reply(message, status = 200, extra = {}) {
  return new Response(message, {
    status,
    headers: corsHeaders({ "Content-Type": "text/plain; charset=utf-8", ...extra })
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    if (request.method !== "GET") return reply("Only GET requests are supported.", 405);

    const requestUrl = new URL(request.url);
    if (requestUrl.pathname === "/health") {
      return reply("Worker is online. Add an ALLOWED_HOSTS variable to enable fetching.");
    }

    const raw = requestUrl.searchParams.get("url");
    if (!raw) return reply("Add a URL using ?url=https%3A%2F%2Fexample.com%2F", 400);

    let target;
    try {
      target = new URL(raw);
    } catch {
      return reply("That does not look like a valid URL.", 400);
    }

    if (target.protocol !== "https:") return reply("Only HTTPS URLs are accepted.", 400);
    if (target.username || target.password) return reply("URLs containing usernames or passwords are not accepted.", 400);
    if (target.port && target.port !== "443") return reply("Only the standard HTTPS port is supported.", 400);

    const allowedHosts = (env.ALLOWED_HOSTS || "")
      .split(",")
      .map(host => host.trim().toLowerCase())
      .filter(Boolean);
    if (allowedHosts.length === 0) {
      return reply("The Worker is deployed, but ALLOWED_HOSTS is not configured yet.", 503);
    }
    if (!allowedHosts.includes(target.hostname.toLowerCase())) {
      return reply("This hostname is not allowed. Add its exact hostname to ALLOWED_HOSTS in your Worker settings.", 403);
    }

    let upstream;
    try {
      upstream = await fetch(target.toString(), {
        method: "GET",
        redirect: "manual",
        headers: { "Accept": "text/*, application/json, application/xml, application/xhtml+xml" }
      });
    } catch {
      return reply("The Worker could not reach that site.", 502);
    }

    if (upstream.status >= 300 && upstream.status < 400) {
      return reply("The site redirected the request. Open its final HTTPS URL directly if that hostname is on your allowlist.", 400);
    }

    const upstreamType = upstream.headers.get("content-type") || "application/octet-stream";
    if (!(/^(text\/|application\/(json|xml|xhtml\+xml))/i.test(upstreamType))) {
      return reply("That site returned a non-text response. This demo supports text, HTML source, XML, and JSON—not images, audio, or video.", 415, {
        "X-Upstream-Type": upstreamType
      });
    }

    const declaredLength = Number(upstream.headers.get("content-length") || "0");
    if (declaredLength > MAX_BYTES) return reply("The response is larger than the 512 KB demo limit.", 413);

    if (!upstream.body) return reply("", upstream.status, {
      "X-Upstream-Status": String(upstream.status),
      "X-Upstream-Type": upstreamType
    });

    const reader = upstream.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BYTES) {
          await reader.cancel();
          return reply("The response exceeded the 512 KB demo limit.", 413);
        }
        chunks.push(value);
      }
    } catch {
      return reply("The response was interrupted while downloading.", 502);
    }

    const body = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return new Response(body, {
      status: upstream.status,
      headers: corsHeaders({
        "Content-Type": "text/plain; charset=utf-8",
        "X-Upstream-Status": String(upstream.status),
        "X-Upstream-Type": upstreamType
      })
    });
  }
};
