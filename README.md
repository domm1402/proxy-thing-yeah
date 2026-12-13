# Safe Web Fetch Demo

A small static frontend plus a Cloudflare Worker backend.

This is **not an unrestricted public web proxy**. The Worker only fetches HTTPS URLs on hostnames you explicitly allow in its `ALLOWED_HOSTS` environment variable. It returns text/JSON responses for testing sites you own or have permission to access.

## Files

- `index.html` — frontend.
- `worker.js` — Cloudflare Worker backend.

## Deploy the Worker

1. Create a Worker in the Cloudflare dashboard.
2. Paste in `worker.js` and deploy.
3. In Worker Settings → Variables, add a variable named `ALLOWED_HOSTS`.
4. Set its value to a comma-separated list of hostnames you own or are authorized to test, e.g. `example.com,docs.example.com`.
5. Copy the Worker URL.

## Connect the frontend

Open `index.html` and replace `PASTE_YOUR_WORKER_URL_HERE` with your Worker URL. Commit the change.

## jsDelivr

After the files are committed, the frontend can be served from:

`https://cdn.jsdelivr.net/gh/domm1402/proxy-thing-yeah@main/index.html`

jsDelivr only serves the static frontend; the Worker performs the server-side fetch.

## Limits

- HTTPS only.
- GET only.
- Exact hostname allowlist required.
- Redirects are not followed.
- Only text and JSON responses are returned.
- Do not use this to bypass school, workplace, or website access controls.
