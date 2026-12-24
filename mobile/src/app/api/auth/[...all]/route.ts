import { appOrigin, auth } from "@/server/auth";
import { failure, mediaType, missing, privateHeaders, readBody, RequestError, requireSameOrigin } from "@/server/http";

export const dynamic = "force-dynamic";

const writes = new Set([
  "sign-up/email", "sign-in/email", "sign-out", "change-password",
  "request-password-reset", "reset-password", "send-verification-email",
]);

type Route = { params: Promise<{ all: string[] }> };

async function handle(request: Request, route: Route) {
  try {
    const { all } = await route.params;
    const action = all.join("/");
    const requestHeaders = new Headers(request.headers);
    if (appOrigin().startsWith("http:")) requestHeaders.delete("x-academic-client-ip");
    let input;
    if (request.method === "POST") {
      requireSameOrigin(request);
      if (!writes.has(action)) missing();
      if (mediaType(request) !== "application/json") throw new RequestError(415, "invalid");
      const body = await readBody(request, 16_384);
      input = new Request(request, { headers: requestHeaders, body });
    } else if (action !== "get-session" && action !== "verify-email" && !(all.length === 2 && all[0] === "reset-password")) {
      missing();
    } else {
      input = new Request(request, { headers: requestHeaders });
    }
    const response = await auth().handler(input);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", privateHeaders["Cache-Control"]);
    headers.set("Referrer-Policy", "no-referrer");
    if (response.status >= 300 && response.status < 400) return new Response(null, { status: response.status, headers });

    headers.delete("Content-Length");
    if (!response.ok) {
      return Response.json({ error: response.status === 429 ? "rate_limited" : "auth_failed" }, { status: response.status, headers });
    }
    const data = await response.json();
    if (action === "get-session") {
      return Response.json(data ? {
        user: { email: data.user.email, emailVerified: data.user.emailVerified },
        session: { expiresAt: data.session.expiresAt },
      } : null, { headers });
    }
    if (action === "sign-up/email") return Response.json({ signedIn: Boolean(data.token) }, { headers });
    return Response.json({ ok: true }, { headers });
  } catch (error) {
    return failure(error);
  }
}

export { handle as GET, handle as POST };
