import { Converter } from "opencc-js";

const traditional = Converter({ from: "cn", to: "tw" });
const simplified = Converter({ from: "tw", to: "cn" });

export function searchTerms(input: string) {
  const query = input.trim().slice(0, 250);
  if (!query) return [];
  return Array.from(new Set([query, traditional(query), simplified(query)]))
    .map((text) => text.replace(/[\\%_]/g, "\\$&"));
}
