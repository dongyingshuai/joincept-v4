import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { ReportControl } from "@/components/report-control";
import { viewer } from "@/server/actor";
import { RequestError } from "@/server/http";
import { messages } from "@/server/messages";
import { locale } from "@/server/locale";

export default async function Conversation({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ notice?: string; before?: string }>;
}) {
  const [{ id }, actor, { t, language }, { notice, before }] = await Promise.all([params, viewer(), locale(), searchParams]);
  if (!actor) redirect("/login");
  const { target, messages: items, next, sendBlock, firstMessage } = await messages(actor, id, before).catch((error) => {
    if (error instanceof RequestError && error.status === 404) notFound();
    throw error;
  });
  return <section className="panel stack conversation-page">
    <div className="row wrap section-heading">
      <div><Link href="/messages">{t("私信")}</Link><h1>{target.name}</h1></div>
      <IdentityTag identity={actor.current} />
    </div>
    <Notice code={notice} />
    <Pager base={`/messages/${id}`} cursor={before} more={next} label="较早的私信" />
    {!items.length && <p className="muted">{t("当前身份与对方暂无对话。")}</p>}
    {items.map((message) => <article className={message.senderId === actor.current.id ? "dm self" : "dm"} key={message.id}>
      <strong>{message.senderId === actor.current.id ? actor.current.name : target.name}</strong>
      <p className="body-copy">{message.body}</p>
      <time dateTime={message.createdAt.toISOString()} className="muted">{new Intl.DateTimeFormat(language, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Shanghai" }).format(message.createdAt)}</time>
      {message.senderId === actor.current.id ? <details>
        <summary>{t("撤回私信")}</summary>
        <ActionForm actor={actor} command="messages/withdraw" back={`/messages/${id}`}>
          <button className="secondary" name="id" value={message.id}>{t("确认撤回")}</button>
        </ActionForm>
      </details> : <ReportControl actor={actor} id={message.id} type="DIRECT_MESSAGE" back={`/messages/${id}`} />}
    </article>)}
    {sendBlock && sendBlock !== notice && <Notice code={sendBlock} />}
    {firstMessage && <p className="muted">{t("对方回复前，你可以先发一条私信。")}</p>}
    {actor.current.name && !sendBlock && <ActionForm actor={actor} command="messages/send" back={`/messages/${id}`}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="requestKey" value={randomUUID()} />
      <label>{t("私信内容")}<textarea name="body" maxLength={1500} rows={3} required /></label>
      <button>{t("发送私信")}</button>
    </ActionForm>}
  </section>;
}
