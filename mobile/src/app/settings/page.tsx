import Link from "next/link";
import { Bookmark, CircleUserRound, Flag } from "lucide-react";
import { db } from "@/server/db";
import { viewer } from "@/server/actor";
import { accountSecurity } from "@/server/messages";
import { hasPermission } from "@/server/staff";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AccountControls } from "@/components/account-controls";
import { auth } from "@/server/auth";
import { locale } from "@/server/locale";

export default async function Settings() {
  const [session, { t, language }, actor] = await Promise.all([
    headers().then((incoming) => auth().api.getSession({ headers: incoming })), locale(), viewer(),
  ]);
  if (!session || !actor) redirect("/login");
  const [verifies, moderates, security] = await Promise.all([
    hasPermission(db(), session.user.id, "VERIFY"), hasPermission(db(), session.user.id, "MODERATE"), accountSecurity(actor),
  ]);
  return (
    <section className="panel stack account-page">
      <h1>{t("账号设置")}</h1>
      <p className="muted">{session.user.email}</p>
      <nav className="row wrap inbox-shortcuts" aria-label={t("账号入口")}>
        <Link href="/settings/identities"><CircleUserRound size={18} aria-hidden="true" />{t("管理身份")}</Link>
        <Link href="/saved"><Bookmark size={18} aria-hidden="true" />{t("收藏")}</Link>
        <Link href="/cases"><Flag size={18} aria-hidden="true" />{t("举报与申诉")}</Link>
        {moderates && <Link href="/staff/moderation">{t("内容审核后台")}</Link>}
        {verifies && <Link href="/staff/verification">{t("核验后台")}</Link>}
      </nav>
      <AccountControls copy={{
        currentPassword: t("当前密码"), newPassword: t("新密码"), change: t("更新密码"), logout: t("退出登录"),
        pending: t("处理中"), success: t("密码已更新。"), error: t("操作未完成，请检查输入或稍后重试。"),
      }} />
      <div className="stack">
        <h2>{t("账号安全记录")}</h2>
        {security.map((item) => <div className="inbox-row row wrap" key={item.id}>
          <span>{t(item.kind === "PASSWORD_CHANGED" ? "密码已变更" : "账号登录")}</span>
          <time dateTime={item.createdAt.toISOString()}>{new Intl.DateTimeFormat(language, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Shanghai" }).format(item.createdAt)}</time>
        </div>)}
      </div>
    </section>
  );
}
