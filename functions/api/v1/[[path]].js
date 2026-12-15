// Keep browser cookies on the Pages origin. Only proxy this app's API.
export async function onRequest({ request }) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/v1/")) return new Response(null, {status: 404});
    if (!["GET", "POST", "PATCH"].includes(request.method)) return new Response(null, {status: 405});
    const headers = new Headers();
    for (const key of ["Origin", "Content-Type", "X-CSRF-Token", "Accept"]) {
        const value = request.headers.get(key);
        if (value) headers.set(key, value);
    }
    const cookies = (request.headers.get("Cookie") || "").split(";")
        .map(c => c.trim()).filter(c => /^attor_(session|csrf)=/.test(c));
    if (cookies.length) headers.set("Cookie", cookies.join("; "));
    const upstream = await fetch("https://attor-backend-ho0o.onrender.com" + url.pathname + url.search, {
        method: request.method, headers, body: request.body, redirect: "manual",
    });
    if (upstream.status >= 300 && upstream.status < 400) return new Response(null, {status: 502});
    const response = new Response(upstream.body, upstream);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
}
