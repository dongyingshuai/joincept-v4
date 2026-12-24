// A trusted ingress supplies ISO country/subdivision codes, never the client address.
export function commentRegion(headers: Headers) {
  const token = process.env.JOINCEPT_GEO_TOKEN;
  if (!token || headers.get("x-joincept-geo-token") !== token) return null;
  const region = headers.get("x-joincept-geo-region")?.trim().toUpperCase();
  if (region === "LOCAL" && process.env.ACADEMIC_LOCAL_TEST === "1") return "LOCAL";
  if (!region || !/^[A-Z]{2}(?:-[A-Z0-9]{1,3})?$/.test(region)) return null;
  return region;
}
