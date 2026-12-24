import { siteName } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { viewer } from "@/server/actor";
import { identityLabel } from "@/components/action-form";
import { AudioLines, ChevronDown, Languages, Search, UserRound } from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { PrimaryNav } from "@/components/primary-nav";
import { locale } from "@/server/locale";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await locale();
  const name = siteName();
  return { title: { default: name, template: `%s · ${name}` }, description: t("科研分享、文献讨论与科研群组") };
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const [{ language, t }, session] = await Promise.all([
    locale(), viewer(),
  ]);
  const identity = session?.current;
  const role = identity ? t(identityLabel(identity.kind)) : "";
  const identityName = identity?.name || t("待设置公开名称");
  return (
    <html lang={language}>
      <body>
        <a className="skip-link" href="#main-content">{t("跳转到主要内容")}</a>
        <header className="topbar">
          <div className="top-inner">
            <Link href="/" className="site-name"><span className="mark"><AudioLines size={22} aria-hidden="true" /></span><span className="site-title">{siteName()}</span></Link>
            <form className="header-search" action="/search" role="search">
              <Search size={18} aria-hidden="true" />
              <input name="q" type="search" required aria-label={t("全站搜索")} placeholder={t("搜索论文、作者、群组或话题")} maxLength={250} />
              <button className="header-search-submit">{t("搜索")}</button>
            </form>
            <div className="row header-actions">
              <Link className="button secondary home-compact-search" href="/search" aria-label={t("打开全站搜索")}><Search size={18} aria-hidden="true" /></Link>
              <form action="/api/language" method="post">
                <button className="plain-button" name="language" value={language === "zh-Hant" ? "zh-Hans" : "zh-Hant"}>
                  <Languages size={17} />{language === "zh-Hant" ? "简体" : "繁體"}
                </button>
              </form>
              {session
                ? <AccountMenu labels={{ account: t("账号"), settings: t("账号设置"), identities: t("身份管理"), saved: t("收藏") }} />
                : <Link className="button secondary header-account" href="/login"><UserRound size={16} aria-hidden="true" />{t("登录")}</Link>}
            </div>
            {identity && <Link href="/settings/identities" className={`identity-switch ${identity.kind === "ACADEMIC" ? "academic" : "community"}`}
              aria-label={`${t("当前身份")} · ${role} · ${identityName} · ${t("切换身份")}`}>
              <UserRound size={17} aria-hidden="true" />
              <span className="identity-switch-label">{role}</span>
              <strong className="identity-switch-name">{identityName}</strong>
              <ChevronDown size={15} aria-hidden="true" />
            </Link>}
          </div>
        </header>
        <div className="shell">
          <PrimaryNav label={t("主导航")} labels={{ home: t("首页"), papers: t("论文"), search: t("搜索"), groups: t("科研群组"), inbox: t("消息"), saved: t("收藏"), compose: t("发布"), register: t("注册") }} signedIn={Boolean(session)} pendingLabel={t("正在加载内容…")} composeHref={identity?.name ? "/posts/new" : "/settings/identities"} />
          <main className="content" id="main-content" tabIndex={-1}>{children}</main>
        </div>
      </body>
    </html>
  );
}
