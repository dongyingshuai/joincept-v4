import Link from "next/link";
import { redirect } from "next/navigation";
import { IdentityTag } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { viewer } from "@/server/actor";
import { conversations } from "@/server/messages";
import { locale } from "@/server/locale";

export default async function Messages({ searchParams }: { searchParams: Promise<{ before?: string }> }) {
  const [actor, { t, language }, { before }] = await Promise.all([viewer(), locale(), searchParams]);
  if (!actor) redirect("/login");
  const { items, next } = await conversations(actor, before);
  return <section className="panel stack inbox-page">
    <div className="row wrap"><h1>{t("私信")}</h1><IdentityTag identity={actor.current} /></div>
    <p className="muted">{t("可通过对方的公开主页发起私信。")}</p>
    {!items.length && <p className="empty-message muted">{t("当前身份暂无私信。")}</p>}
    {items.map(({ person, lastAt }) => <div className="inbox-row row" key={person.id}>
      <Link href={`/messages/${person.id}`}>{person.name}</Link>
      <time dateTime={lastAt.toISOString()} className="muted">{new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "Asia/Shanghai" }).format(lastAt)}</time>
    </div>)}
    <Pager base="/messages" cursor={before} more={next} label="较早的会话" />
  </section>;
}
