import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, MessageSquareText } from "lucide-react";
import { DiscoveryVisit } from "@/components/discovery-visit";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { PaperByline } from "@/components/papers";
import { Thread } from "@/components/threads";
import { db } from "@/server/db";
import { discussion, discussionLabels } from "@/server/discussion";
import { viewer } from "@/server/actor";
import { myClaim, reviewLabels } from "@/server/claims";
import { getPaper } from "@/server/papers";
import { RequestError } from "@/server/http";
import { locale } from "@/server/locale";

export default async function Paper({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ notice?: string; sort?: string; comment?: string; before?: string }>;
}) {
  const [{ id }, { notice, sort, comment, before }, { t }, actor] = await Promise.all([params, searchParams, locale(), viewer()]);
  const paper = await getPaper(id).catch((error) => {
    if (error instanceof RequestError && error.status === 404) notFound();
    throw error;
  });
  const academic = actor?.current.kind === "ACADEMIC" ? actor : null;
  const [claim, thread, preference, bookmark] = await Promise.all([
    academic ? myClaim(id, academic) : null,
    discussion(id, sort, comment, before),
    actor ? db().notificationPreference.findUnique({ where: { paperId_identityId: { paperId: id, identityId: actor.current.id } }, select: { mode: true } }) : null,
    actor ? db().paperBookmark.findUnique({ where: { identityId_paperId: { identityId: actor.current.id, paperId: id } }, select: { paperId: true } }) : null,
  ]);
  const discussionPath = `/papers/${id}${sort === "oldest" ? "?sort=oldest" : ""}#discussion`;
  return <div className="stack reading-page paper-page">
    {actor?.profile.personalizedDiscovery && <DiscoveryVisit id={id} kind="PAPER" identity={actor.current.id} revision={actor.revision} />}
    <nav className="muted crumb" aria-label={t("页面路径")}><Link href="/papers">{t("论文库")}</Link> / {t("论文详情")}</nav>
    <article className="panel stack paper-masthead">
      <h1 className="paper-title">{paper.title}</h1>
      <PaperByline authors={paper.authors} />
      <dl className="facts paper-facts">
        <div><dt>DOI</dt><dd>{paper.originalUrl ? <a href={paper.originalUrl} target="_blank" rel="noreferrer">{paper.doi}</a> : t("来源未提供")}</dd></div>
        <div><dt>{t("出版物")}</dt><dd>{paper.journal || t("来源未提供")}</dd></div>
        <div><dt>{t("出版日期")}</dt><dd>{paper.publishedOn || t("来源未提供")}</dd></div>
        <div><dt>{t("元数据来源")}</dt><dd>{paper.source}</dd></div>
      </dl>
      <div className="row wrap">
        {paper.originalUrl && <a className="button secondary" href={paper.originalUrl} target="_blank" rel="noreferrer">{t("访问原文")}<ExternalLink size={15} /></a>}
        {actor && <ActionForm actor={actor} command="papers/bookmark" back={`/papers/${id}`} className="row">
          <input type="hidden" name="id" value={id} />
          <button className="secondary" name="active" value={String(!bookmark)} aria-pressed={Boolean(bookmark)}>{t(bookmark ? "取消收藏论文" : "收藏论文")}</button>
        </ActionForm>}
        <a className="button" href="#discussion"><MessageSquareText size={16} aria-hidden="true" />{t("查看公开讨论")}</a>
      </div>
      <Notice code={notice} />
    </article>
    {academic?.current.name && <section className="panel stack paper-claim">
      <div className="row wrap"><h2>{t("作者认领")}</h2>{claim && <span className="tag">{t(reviewLabels[claim.status])}</span>}</div>
      {(!claim || claim.status === "REJECTED" || claim.status === "REVOKED") && paper.authors.length > 0 && <details>
        <summary>{t("申请认领这篇论文")}</summary>
        <ActionForm actor={academic} command="papers/claim" back={`/papers/${id}`}>
          <IdentityTag identity={academic.current} />
          <input type="hidden" name="id" value={id} />
          <label>{t("论文中的署名")}<select name="paperAuthorId" aria-label={t("论文中的署名")} required>
            {paper.authors.map((author) => <option key={author.id} value={author.id}>{author.position}. {author.name}</option>)}
          </select></label>
          <label>{t("核验依据（仅审核人员可见）")}<textarea name="evidence" minLength={10} maxLength={1800} rows={3} placeholder={t("例如机构公开页面及署名说明。请勿填写密码或证件号码。")} required /></label>
          <button>{t("提交认领申请")}</button>
        </ActionForm>
      </details>}
      {!paper.authors.length && <p className="muted">{t("来源缺少署名记录，暂无法申请认领。")}</p>}
    </section>}
    <section className="panel stack discussion-panel" id="discussion">
      <div className="row wrap section-heading">
        <h2>{t("公开讨论")}</h2>
        <nav className="row discussion-sort" aria-label={t("讨论排序")}>
          <Link aria-current={sort !== "oldest" ? "page" : undefined} href={`/papers/${id}#discussion`}>{t("最新")}</Link>
          <Link aria-current={sort === "oldest" ? "page" : undefined} href={`/papers/${id}?sort=oldest#discussion`}>{t("最早")}</Link>
        </nav>
      </div>
      {actor && <details className="discussion-preferences">
        <summary>{t("论文讨论通知设置")}</summary>
        <ActionForm actor={actor} command="papers/preferences" back={discussionPath}>
          <IdentityTag identity={actor.current} />
          <input type="hidden" name="id" value={id} />
          <label>{t("当前身份的通知方式")}<select name="mode" aria-label={t("当前身份的通知方式")} defaultValue={preference?.mode ?? "IMMEDIATE"}>
            <option value="IMMEDIATE">{t("逐条提醒")}</option>
            <option value="SUMMARY">{t("收件箱内汇总")}</option>
            <option value="MUTE">{t("静音")}</option>
          </select></label>
          <button>{t("保存设置")}</button>
        </ActionForm>
      </details>}
      <Thread comments={thread.comments} actor={actor} id={id} command="papers/comment" back={discussionPath} choices={discussionLabels} />
      <Pager base={discussionPath} cursor={before} more={thread.next} label="更多评论" />
    </section>
  </div>;
}
