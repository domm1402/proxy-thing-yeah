export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store"
    };

    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: cors });

    const raw = new URL(request.url).searchParams.get("url");
    if (!raw) return new Response("Missing ?url=", { status: 400, headers: cors });

    let target;
    try { target = new URL(raw); } catch {
      return new Response("Invalid URL", { status: 400, headers: cors });
    }

    if (target.protocol !== "https:") {
      return new Response("HTTPS URLs only", { status: 400, headers: cors });
    }

    const allowed = (env.ALLOWED_HOSTS || "")
      .split(",").map(host => host.trim().toLowerCase()).filter(Boolean);
    const hostname = target.hostname.toLowerCase();

    if (!allowed.includes(hostname)) {
      return new Response("Host is not on this Worker’s ALLOWED_HOSTS list", { status: 403, headers: cors });
    }

    let upstream;
    try {
      upstream = await fetch(target.toString(), {
        method: "GET",
        redirect: "manual",
        headers: { "Accept": "text/plain, application/json" }
      });
    } catch {
      return new Response("Upstream request failed", { status: 502, headers: cors });
    }

    if (upstream.status >= 300 && upstream.status < 400) {
      return new Response("Redirects are not followed. Use the final allowlisted URL directly.", { status: 400, headers: cors });
    }

    const type = upstream.headers.get("content-type") || "";
    if (!/(text\/plain|application\/json)/i.test(type)) {
      return new Response("Only text/plain and application/json responses are supported", { status: 415, headers: cors });
    }

    const length = Number(upstream.headers.get("content-length") || "0");
    if (length > 512000) return new Response("Response too large (512 KB limit)", { status: 413, headers: cors });

    return new Response(upstream.body, {
      status: upstream.status,
      headers: { ...cors, "X-Upstream-Status": String(upstream.status) }
    });
  }
};
