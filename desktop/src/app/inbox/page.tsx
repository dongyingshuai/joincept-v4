import Link from "next/link";
import { Bell, CircleAlert, Mail, UsersRound } from "lucide-react";
import { redirect } from "next/navigation";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { viewer, type Actor } from "@/server/actor";
import { groupRejectionSearch, queryLink } from "@/lib/links";
import { Pager } from "@/components/pager";
import { locale } from "@/server/locale";
import { inbox, notificationLabels } from "@/server/notifications";
import { cursorPosition } from "@/server/pagination";

type Item = Awaited<ReturnType<typeof inbox>>["items"][number];

async function Row({ item, actor, back }: { item: Item; actor: Actor; back: string }) {
  const { t, language } = await locale();
  const label = item.kind === "GROUP" && item.targetPath.endsWith(groupRejectionSearch) ? "入群申请未通过" : notificationLabels[item.kind];
  return <div className={`inbox-row row wrap ${item.readAt ? "" : "inbox-unread"}`}>
    <div className="row inbox-entry"><span className="notice-symbol"><Bell size={17} aria-hidden="true" /></span><div className="stack">
      <Link className={item.readAt ? "" : "unread"} href={item.targetPath}>{t(label)}</Link>
      <time className="muted" dateTime={item.createdAt.toISOString()}>{new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Shanghai" }).format(item.createdAt)}</time>
    </div></div>
    {!item.readAt && <ActionForm actor={actor} command="inbox/read" back={back}>
      <button className="secondary" name="id" value={item.id}>{t("标为已读")}</button>
    </ActionForm>}
  </div>;
}

export default async function Inbox({ searchParams }: { searchParams: Promise<{ notice?: string; before?: string; digest?: string }> }) {
  const [actor, { t }, params] = await Promise.all([viewer(), locale(), searchParams]);
  if (!actor) redirect("/login");
  const before = cursorPosition(params.before) ? params.before : undefined;
  const back = before ? queryLink("/inbox", "before", before) : "/inbox";
  const { items, unreadCount, next } = await inbox(actor, before);
  const digest = new Map<string, Item[]>();
  for (const item of items) {
    if (!item.summarized || !item.paperId) continue;
    const group = digest.get(item.paperId) ?? [];
    group.push(item);
    digest.set(item.paperId, group);
  }
  return <section className="panel stack inbox-page">
    <div className="row wrap section-heading">
      <div className="row wrap"><h1>{t("消息中心")}</h1><IdentityTag identity={actor.current} /></div>
      {!!unreadCount && <ActionForm actor={actor} command="inbox/read" back={back}>
        <button className="secondary">{t("全部标为已读")} · {unreadCount}</button>
      </ActionForm>}
    </div>
    <nav className="row wrap inbox-shortcuts" aria-label={t("消息入口")}>
      <Link href="/inbox/invitations"><UsersRound size={18} aria-hidden="true" />{t("群组邀请")}</Link>
      <Link href="/messages"><Mail size={18} aria-hidden="true" />{t("私信")}</Link>
      <Link href="/cases"><CircleAlert size={18} aria-hidden="true" />{t("举报与申诉")}</Link>
    </nav>
    <Notice code={params.notice} />
    {!items.length && <p className="empty-message muted">{t("当前身份暂无通知。")}</p>}
    {Array.from(digest, ([paperId, rows]) => {
      const title = rows[0].paperTitle || t("论文讨论汇总");
      const unread = rows.filter((item) => !item.readAt).length;
      const anchor = `digest-${paperId}`;
      const digestBack = `${queryLink(back, "digest", paperId)}#${anchor}`;
      return <details key={paperId} id={anchor} className="review-row" open={params.digest === paperId}>
        <summary><span className="digest-summary">
          <strong>{title}</strong>
          <span className="muted">{rows.length} {t("条讨论提醒")}{unread > 0 && ` · ${unread} ${t("条未读")}`}</span>
        </span></summary>
        {rows.map((item) => <Row key={item.id} item={item} actor={actor} back={digestBack} />)}
      </details>;
    })}
    {items.filter((item) => !item.summarized).map((item) => <Row key={item.id} item={item} actor={actor} back={back} />)}
    <Pager base="/inbox" cursor={before} more={next || null} label="较早的通知" />
  </section>;
}
