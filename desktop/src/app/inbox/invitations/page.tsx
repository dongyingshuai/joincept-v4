import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { viewer } from "@/server/actor";
import { invitations } from "@/server/groups";
import { locale } from "@/server/locale";

export default async function Invitations({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const [actor, { t, language }, { notice }] = await Promise.all([viewer(), locale(), searchParams]);
  if (!actor) redirect("/login");
  const items = await invitations(actor);
  return <section className="panel stack">
    <div className="row wrap section-heading">
      <div className="row wrap"><h1>{t("群组邀请")}</h1><IdentityTag identity={actor.current} /></div>
      <Link href="/inbox">{t("返回消息中心")}</Link>
    </div>
    <Notice code={notice} />
    {!items.length && <p className="muted">{t("当前身份暂无有效邀请。")}</p>}
    {items.map(({ group, expiresAt }) => <article key={group.id} className="paper-row stack">
      <h2>{group.name}</h2><p className="body-copy">{group.description}</p>
      <p className="muted">{t("到期日")} {new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "Asia/Shanghai" }).format(expiresAt)}</p>
      <ActionForm actor={actor} command="groups/join" back="/inbox/invitations">
        <button name="id" value={group.id}>{t("接受邀请并入群")}</button>
      </ActionForm>
    </article>)}
  </section>;
}
