# Safe Web Fetch Demo

A small static frontend plus a Cloudflare Worker backend.

This is a restricted fetch-and-inspect tool, not a full browsing proxy. The Worker only fetches HTTPS URLs on exact hostnames you explicitly allow in its `ALLOWED_HOSTS` environment variable. Use it with sites you own or are authorized to test.

## Files

- `index.html` — frontend with Worker connection test and URL fetch form.
- `worker.js` — Cloudflare Worker backend.

## Deploy the Worker

1. In the Cloudflare dashboard, open **Workers & Pages** and create a Worker.
2. Paste the contents of `worker.js` into the editor and deploy.
3. Open the Worker settings and add a text environment variable named `ALLOWED_HOSTS`.
4. Set its value to exact hostnames you own or are authorized to test, separated by commas. Example: `example.com,docs.example.com`. Do not include `https://` or paths.
5. Deploy the Worker again if the dashboard asks you to apply the variable change.
6. Copy the Worker URL (it usually ends in `.workers.dev`).

## Open the frontend

You can serve `index.html` from GitHub Pages, jsDelivr, or a local web server. When it opens, paste your Worker URL into the **Your Cloudflare Worker URL** field and select **Test connection**. Then enter an HTTPS URL whose exact hostname is in `ALLOWED_HOSTS` and select **Fetch page**.

jsDelivr URL for this repository:

`https://cdn.jsdelivr.net/gh/domm1402/proxy-thing-yeah@main/index.html`

jsDelivr serves only the static frontend. Cloudflare runs the backend fetch.

## What it supports

- HTTPS requests using GET.
- Exact hostname allowlist.
- Text, HTML source, XML, and JSON responses.
- Responses up to 512 KB.
- A `/health` endpoint to check whether the Worker is online.

## Limitations

- It does not render fetched websites or run their JavaScript.
- It does not fetch images, audio, or video.
- Redirects are not followed; use the final HTTPS URL if its hostname is allowlisted.
- It does not bypass logins, paywalls, school/workplace filters, or website access controls.
