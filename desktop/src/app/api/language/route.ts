import { cookies } from "next/headers";
import { appOrigin } from "@/server/auth";
import { failure, privateHeaders, requestData, RequestError } from "@/server/http";

export async function POST(req: Request) {
  try {
    const { language } = await requestData(req, { limit: 1024 });
    if (language !== "zh-Hans" && language !== "zh-Hant") throw new RequestError(400, "invalid");
    const origin = appOrigin();
    (await cookies()).set("academic-language", language, {
      path: "/", sameSite: "lax", secure: origin.startsWith("https:"), maxAge: 31536000,
    });
    const referrer = req.headers.get("referer");
    const back = referrer ? URL.parse(referrer, origin) : null;
    const target = back?.origin === origin ? back : new URL("/", origin);
    return new Response(null, { status: 303, headers: { ...privateHeaders, Location: target.toString() } });
  } catch (error) {
    return failure(error);
  }
}
