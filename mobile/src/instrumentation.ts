export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { backgroundDelivery } = await import("@/server/notifications");
  setInterval(() => void backgroundDelivery(), 15_000).unref();
}
