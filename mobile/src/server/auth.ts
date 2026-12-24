import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import nodemailer from "nodemailer";
import { siteName } from "@/lib/site";
import { db } from "@/server/db";

export function appOrigin() {
  const url = new URL(process.env.APP_URL ?? "http://127.0.0.1:3000");
  if (url.protocol !== "https:" && (url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname))) {
    throw new Error("Use HTTPS for non-local APP_URL");
  }
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("APP_URL must be an origin");
  }
  return url.origin;
}

export function mailAvailable() {
  return Boolean(process.env.SMTP_URL && process.env.MAIL_FROM);
}

function smtpTransport(url: URL, appUrl: string) {
  if (url.protocol !== "smtp:" && url.protocol !== "smtps:") throw new Error("SMTP_URL must use smtp or smtps");
  const secure = url.protocol === "smtps:";
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  return nodemailer.createTransport({
    host: url.hostname.replace(/^\[|\]$/g, ""),
    port: Number(url.port) || (secure ? 465 : 587),
    secure,
    requireTLS: !secure && (!local || appUrl.startsWith("https:")),
    tls: { rejectUnauthorized: true },
    auth: (url.username || url.password) ? { user: decodeURIComponent(url.username), pass: decodeURIComponent(url.password) } : undefined,
    connectionTimeout: 6_000,
    greetingTimeout: 6_000,
    socketTimeout: 12_000,
  });
}

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("BETTER_AUTH_SECRET requires 32 or more characters");
  const baseURL = appOrigin();
  const isolatedTest = process.env.ACADEMIC_LOCAL_TEST === "1" && new URL(baseURL).hostname === "127.0.0.1";
  const transporter = mailAvailable() ? smtpTransport(new URL(process.env.SMTP_URL!), baseURL) : undefined;
  if (baseURL.startsWith("https:") && !transporter) throw new Error("SMTP is required on HTTPS origins");
  async function sendMail(to: string, subject: string, url: string) {
    await transporter?.sendMail({ from: process.env.MAIL_FROM, to, subject, text: url });
  }
  return betterAuth({
    appName: siteName(),
    baseURL,
    secret,
    database: prismaAdapter(db(), { provider: "postgresql", transaction: true }),
    user: { modelName: "account" },
    account: { modelName: "authCredential" },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: Boolean(transporter),
      revokeSessionsOnPasswordReset: true,
      ...(transporter && {
        sendResetPassword: async ({ user, url }) => sendMail(user.email, `重设 ${siteName()} 密码`, url),
      }),
    },
    emailVerification: transporter ? {
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }) => sendMail(user.email, `验证 ${siteName()} 邮箱`, url),
    } : undefined,
    advanced: { ipAddress: { ipAddressHeaders: ["x-academic-client-ip"] } },
    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: "authRateLimit",
      customRules: {
        "/sign-in/email": { window: 60, max: 15 },
        "/sign-up/email": { window: 60, max: isolatedTest ? 300 : 15 },
        "/request-password-reset": { window: 60, max: 5 },
        "/send-verification-email": { window: 60, max: 5 },
        "/reset-password": { window: 60, max: 8 },
      },
    },
    logger: { disabled: true },
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function auth() {
  return instance ??= createAuth();
}
