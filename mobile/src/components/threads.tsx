import { randomUUID } from "node:crypto";
import Image from "next/image";
import Link from "next/link";
import type { Actor } from "@/server/actor";
import { commentLink } from "@/lib/links";
import { locale } from "@/server/locale";
import { ReportControl } from "@/components/report-control";
import { ActionForm, identityLabel, IdentityTag } from "@/components/action-form";

export type ThreadItem = {
  id: string; parentId: string | null; parentLinkId?: string; body: string; createdAt: Date;
  author: Actor["current"]; badge?: string; category?: string; figure?: string | null;
};

function orderComments(comments: ThreadItem[]) {
  const children = new Map<string | null, ThreadItem[]>();
  for (const comment of comments) {
    const siblings = children.get(comment.parentId) ?? [];
    siblings.push(comment);
    children.set(comment.parentId, siblings);
  }
  const pending = (children.get(null) ?? []).slice().reverse().map((item) => ({ item, depth: 0 }));
  const result = [];
  while (pending.length) {
    const next = pending.pop()!;
    result.push(next);
    for (const reply of (children.get(next.item.id) ?? []).slice().reverse()) pending.push({ item: reply, depth: next.depth + 1 });
  }
  return result;
}

export async function AuthorLine({ author, date, badge }: { author: Actor["current"]; date?: Date; badge?: string }) {
  const { t, language } = await locale();
  return <div className="row author-line wrap">
    <span className="avatar mini" aria-hidden="true">{author.avatarId
      ? <Image src={`/api/v1/media/${author.avatarId}`} alt="" width={30} height={30} unoptimized />
      : author.name?.slice(0, 1) || "·"}</span>
    <Link href={`/profiles/${author.id}`}>{author.name || t("用户")}</Link>
    <span className={`identity-tag ${author.kind === "ACADEMIC" ? "academic" : "community"}`}>{t(identityLabel(author.kind))}</span>
    {badge && <span className="identity-tag verified">{t(badge)}</span>}
    {date && <time className="muted" dateTime={date.toISOString()}>{new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "Asia/Shanghai" }).format(date)}</time>}
  </div>;
}

export async function CommentComposer({ actor, id, parentId, command, back, choices }: {
  actor: Actor; id: string; parentId?: string; command: string; back: string; choices?: Record<string, string>;
}) {
  const { t } = await locale();
  return <ActionForm actor={actor} command={command} back={back} className="stack comment-composer">
    <IdentityTag identity={actor.current} />
    <input type="hidden" name="id" value={id} />
    {command === "papers/comment" && <input type="hidden" name="requestKey" value={randomUUID()} />}
    {parentId && <input type="hidden" name="parentId" value={parentId} />}
    {choices && <div className="form-grid">
      <label>{t("讨论类型")}<select name="category" aria-label={t("讨论类型")}>
        {Object.entries(choices).map(([key, name]) => <option value={key} key={key}>{t(name)}</option>)}
      </select></label>
      <label>{t("图表编号或章节（选填）")}<input name="figure" placeholder="Fig. 2B / § 3.1" maxLength={64} /></label>
    </div>}
    <label>{t(parentId ? "回复内容" : "发表评论")}<textarea name="body" rows={parentId ? 2 : 3} maxLength={2500} required /></label>
    <button>{t(parentId ? "发布回复" : "发布评论")}</button>
  </ActionForm>;
}

export async function Thread({ comments, actor, id, command, back, choices, closed }: {
  comments: ThreadItem[]; actor: Actor | null; id: string; command: string; back: string; choices?: Record<string, string>; closed?: boolean;
}) {
  const { t } = await locale();
  const canComment = !closed && actor?.current.name;
  const target = command === "papers/comment" ? "PAPER_COMMENT" : command === "groups/comments" ? "GROUP_COMMENT" : "POST_COMMENT";
  return <section className="thread stack" aria-label={t("讨论")}>
    {!comments.length && <p className="muted">{t("还没有评论。")}</p>}
    <ol className="thread-list">
      {orderComments(comments).map(({ item, depth }) => <li key={item.id} id={`comment-${item.id}`} className={depth ? "reply" : ""} style={{ "--depth": Math.min(depth, 4) } as React.CSSProperties}>
        <AuthorLine author={item.author} date={item.createdAt} badge={item.badge} />
        {item.parentLinkId && <a className="text-link" href={commentLink(back, item.parentLinkId)}>{t("查看上一级评论")}</a>}
        {(item.category || item.figure) && <div className="row wrap thread-citation">
          {item.category && <span className="tag">{t(item.category)}</span>}
          {item.figure && <span className="tag">{t("图表")} · {item.figure}</span>}
        </div>}
        <p className="body-copy">{item.body}</p>
        <div className="row wrap thread-tools">
          <a href={commentLink(back, item.id)}>{t("评论链接")}</a>
          {actor && <ReportControl actor={actor} id={item.id} type={target} back={back} />}
          {command === "posts/comment" && actor?.current.id === item.author.id && <details>
            <summary>{t("编辑或删除")}</summary>
            <ActionForm actor={actor} command="posts/comments/edit" back={back}>
              <input type="hidden" name="id" value={item.id} />
              <label>{t("修改评论")}<textarea name="body" defaultValue={item.body} maxLength={2500} rows={2} required /></label>
              <button>{t("保存修改")}</button>
            </ActionForm>
            <ActionForm actor={actor} command="posts/comments/withdraw" back={back}>
              <button name="id" value={item.id} className="secondary">{t("删除评论")}</button>
            </ActionForm>
          </details>}
          {command === "papers/comment" && actor?.current.id === item.author.id && <details>
            <summary>{t("删除自己的评论")}</summary>
            <ActionForm actor={actor} command="papers/withdraw-comment" back={back}>
              <button name="id" value={item.id}>{t("确认删除")}</button>
            </ActionForm>
          </details>}
          {canComment && <details>
            <summary>{t("回复")}</summary>
            <CommentComposer actor={actor} id={id} parentId={item.id} command={command} back={back} choices={choices} />
          </details>}
        </div>
      </li>)}
    </ol>
    {canComment
      ? <CommentComposer actor={actor} id={id} command={command} back={back} choices={choices} />
      : closed ? <p className="muted">{t("加入群组后可参与讨论。")}</p> : <p className="muted"><Link href={actor ? "/settings/identities" : "/login"}>{t(actor ? "填写当前身份资料后参与讨论" : "登录后参与讨论")}</Link></p>}
  </section>;
}
