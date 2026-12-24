import Link from "next/link";
import { redirect } from "next/navigation";
import { UsersRound } from "lucide-react";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { viewer } from "@/server/actor";
import { groupDirectory, groupTypes } from "@/server/groups";
import { locale } from "@/server/locale";

export default async function Groups({ searchParams }: { searchParams: Promise<{ mine?: string; notice?: string; before?: string }> }) {
  const [actor, { t }, query] = await Promise.all([viewer(), locale(), searchParams]);
  const mine = query.mine === "1";
  const before = typeof query.before === "string" ? query.before : undefined;
  if (mine && !actor) redirect("/login");
  const { items: groups, next } = await groupDirectory(actor, mine, before);
  return <div className="stack directory-page">
    <section className="panel stack directory-heading group-directory-heading">
      <h1>{t("科研群组")}</h1>
      <nav className="tabs search-tabs" aria-label={t("群组列表")}>
        <Link href="/groups" aria-current={!mine ? "page" : undefined}>{t("发现群组")}</Link>
        {actor && <Link href="/groups?mine=1" aria-current={mine ? "page" : undefined}>{t("我的群组")}</Link>}
      </nav>
      <Notice code={query.notice} />
      {actor?.current.name ? <details>
        <summary>{t("创建科研群组")}</summary>
        <ActionForm actor={actor} command="groups/create" back="/groups">
          <IdentityTag identity={actor.current} />
          <div className="form-grid">
            <label>{t("群组名称")}<input name="name" minLength={2} maxLength={80} required /></label>
            <label>{t("研究方向或话题")}<input name="topic" maxLength={32} required /></label>
          </div>
          <label>{t("简介")}<textarea name="description" rows={3} maxLength={1000} required /></label>
          <label>{t("加入方式")}<select name="visibility" aria-label={t("加入方式")}>
            {Object.entries(groupTypes).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}
          </select></label>
          <button>{t("创建群组")}</button>
        </ActionForm>
      </details> : <Link href={actor ? "/settings/identities" : "/login"}>{t(actor ? "填写当前身份资料后可建群" : "登录后可创建群组")}</Link>}
    </section>
    <section className="stack directory-results" id="group-directory">
      <h2>{t(mine ? "当前身份的群组" : "浏览群组")}</h2>
      {!groups.length && <p className="muted">{t("暂无可查看的群组。")}</p>}
      <div className="group-cards">
        {groups.map((group) => <article className="panel stack group-card" key={group.id}>
          <div className="row wrap section-heading">
            <span className="avatar group-avatar"><UsersRound size={21} aria-hidden="true" /></span>
            <span className="tag">{t(groupTypes[group.visibility])}</span>
          </div>
          <h3><Link className="text-link" href={`/groups/${group.id}`}>{group.name}</Link></h3>
          <p className="muted">{group.topic} · {group.memberCount} {t("名成员")}</p>
          <p className="body-copy preview-copy">{group.description}</p>
        </article>)}
      </div>
      <Pager base={mine ? "/groups?mine=1#group-directory" : "/groups#group-directory"} cursor={before} more={next} label="查看更多群组" />
    </section>
  </div>;
}
