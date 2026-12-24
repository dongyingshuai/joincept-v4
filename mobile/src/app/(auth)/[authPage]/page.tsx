import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { locale } from "@/server/locale";
import { mailAvailable } from "@/server/auth";

const titles = {
  login: "登录",
  register: "注册账号",
  "forgot-password": "找回密码",
  "reset-password": "设置新密码",
  "resend-verification": "重发验证邮件",
} as const;

export default async function AuthPage({ params, searchParams }: {
  params: Promise<{ authPage: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ authPage }, { token }, { t }] = await Promise.all([params, searchParams, locale()]);
  if (!Object.hasOwn(titles, authPage)) notFound();
  const mode = authPage as keyof typeof titles;
  const mail = mailAvailable();
  const available = mode === "forgot-password" || mode === "resend-verification" ? mail : mode === "reset-password" ? Boolean(token) : true;
  return (
    <section className="panel auth-card">
      <h1>{t(titles[mode])}</h1>
      {mode === "register" && <p className="muted">{t("同一个账号可以管理学术身份和社区身份。")}</p>}
      {available ? <AuthForm mode={mode} token={token} copy={{
        email: t("邮箱地址"), password: t("密码"), submit: t(titles[mode]), pending: t("正在提交"),
        error: t(mode === "login" ? "登录失败，请检查邮箱、验证状态和密码。" : "操作未完成，请检查输入或稍后重试。"),
        rateLimited: t("请求过于频繁，请稍后再试。"),
        done: t(mode === "forgot-password" ? "若邮箱可用于找回密码，你将收到重设链接。" :
          mode === "resend-verification" ? "若邮箱需要验证，你将收到验证邮件。" : "密码已更新。"),
        verification: t("请打开邮件中的链接验证邮箱后登录。"),
      }} /> : <p className="muted">{t(mode === "reset-password" ? "重设链接无法使用，请重新申请。" : "此环境尚未配置邮件。")}</p>}
      <div className="row wrap">
        {mode === "login" ? <Link href="/register">{t("创建账号")}</Link> : <Link href="/login">{t("返回登录")}</Link>}
        {(mode === "login" || mode === "reset-password") && <Link href="/forgot-password">{t("找回密码")}</Link>}
        {mail && (mode === "login" || mode === "register") && <Link href="/resend-verification">{t("重发验证邮件")}</Link>}
      </div>
    </section>
  );
}
