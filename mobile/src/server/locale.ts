import { cookies } from "next/headers";
import { Converter } from "opencc-js";

const toTraditional = Converter({ from: "cn", to: "tw" });

export async function locale() {
  const traditional = (await cookies()).get("academic-language")?.value === "zh-Hant";
  return {
    language: traditional ? "zh-Hant" : "zh-Hans",
    t: (text: string) => traditional ? toTraditional(text) : text,
  };
}
