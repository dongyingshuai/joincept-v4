import Link from "next/link";
import { notFound } from "next/navigation";
import { UsersRound } from "lucide-react";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { AuthorLine } from "@/components/threads";
import { ReportControl } from "@/components/report-control";
import { viewer } from "@/server/actor";
import { groupPage, groupTypes, roleLabels } from "@/server/groups";
import { RequestError } from "@/server/http";
import { locale } from "@/server/locale";
import { queryLink } from "@/lib/links";

export default async function Group({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ notice?: string; before?: string; membersBefore?: string; members?: string }>;
}) {
  const [{ id }, search, actor, { t }] = await Promise.all([params, searchParams, viewer(), locale()]);
  const before = typeof search.before === "string" ? search.before : undefined;
  const membersBefore = typeof search.membersBefore === "string" ? search.membersBefore : undefined;
  const membersView = search.members === "pending" ? "pending" : "active";
  const { group, isMember, isManager, canRead, members, posts, current, postsNext, membersNext } = await groupPage(id, actor, {
    postsBefore: before, membersBefore, membersView,
  }).catch((error) => {
    if (error instanceof RequestError && error.status === 404) notFound();
    throw error;
  });
  const back = `/groups/${id}`;
  const discussionBase = membersView === "pending" && isManager ? `${back}?members=pending#group-discussion` : `${back}#group-discussion`;
  const discussionPage = membersBefore && isMember ? queryLink(discussionBase, "membersBefore", membersBefore) : discussionBase;
  const membersTab = before ? queryLink(`${back}#members`, "before", before) : `${back}#members`;
  const membersPage = membersView === "pending" && isManager ? queryLink(membersTab, "members", "pending") : membersTab;
  const manageBack = membersBefore ? queryLink(membersPage, "membersBefore", membersBefore) : membersPage;
  return <div className="stack group-page">
    <nav className="muted crumb"><Link href="/groups">{t("科研群组")}</Link> / {group.name}</nav>
    <section className="panel stack group-masthead">
      <div className="row wrap section-heading">
        <div className="row"><span className="avatar group-avatar"><UsersRound size={25} /></span><div><h1>{group.name}</h1>
          <span className="muted">{t(groupTypes[group.visibility])} · {group.topic} · {group.memberCount} {t("名成员")}</span></div></div>
        {actor && <IdentityTag identity={actor.current} />}
      </div>
      <p className="body-copy">{group.description}</p>
      <Notice code={search.notice} />
      {actor && <ReportControl actor={actor} id={id} type="GROUP" back={back} />}
      <div className="row wrap">
        {current?.status === "PENDING" && <span className="tag">{t("待审核")}</span>}
        {isMember && current && <span className="tag verified">{t(roleLabels[current.role])}</span>}
        {!current && actor?.current.name && <ActionForm actor={actor} command="groups/join" back={back}>
          <button name="id" value={id}>{t(group.visibility === "APPLY" ? "申请加入" : "加入群组")}</button>
        </ActionForm>}
        {!actor && <Link className="button secondary" href="/login">{t("登录后可加入")}</Link>}
        {actor && current && <details><summary>{t(isMember ? "退出群组" : "撤回申请")}</summary>
          {current.role === "OWNER" && <p className="muted">{t("有其他成员时须先转交群主。仅剩群主时退出将关闭群组。")}</p>}
          <ActionForm actor={actor} command="groups/leave" back="/groups">
            <button name="id" value={id}>{t("确认退出")}</button>
          </ActionForm>
        </details>}
      </div>
    </section>
    <div className="feed-layout group-layout">
      <div className="stack">
        {canRead && <section className="panel stack group-announcement" id="announcement">
          <h2>{t("公告")}</h2>
          <p className={group.announcement ? "body-copy" : "muted"}>{group.announcement || t("暂无公告")}</p>
          {isManager && actor && <details><summary>{t("编辑公告")}</summary>
            <ActionForm actor={actor} command="groups/announce" back={back + "#announcement"}>
              <IdentityTag identity={actor.current} />
              <input type="hidden" name="id" value={id} />
              <label>{t("公告内容")}<textarea name="text" defaultValue={group.announcement} rows={3} maxLength={2000} /></label>
              <button>{t("保存公告")}</button>
            </ActionForm>
          </details>}
        </section>}
        <section className="panel stack" id="group-discussion">
          <h2>{t("群组讨论")}</h2>
          {isMember && actor && <details><summary>{t("发布群组讨论")}</summary>
            <ActionForm actor={actor} command="groups/posts" back={back}>
              <input type="hidden" name="id" value={id} /><IdentityTag identity={actor.current} />
              <label>{t("标题")}<input name="title" minLength={3} maxLength={160} required /></label>
              <label>{t("正文")}<textarea name="body" maxLength={8000} rows={4} required /></label>
              <button>{t("发布讨论")}</button>
            </ActionForm>
          </details>}
          {!canRead && <p className="muted">{t("通过入群审核后可阅读群组讨论。")}</p>}
          {canRead && !posts.length && <p className="muted">{t("暂时没有讨论。")}</p>}
          {posts.map((post) => <article className="paper-row stack" key={post.id}>
            <AuthorLine author={post.author} date={post.createdAt} />
            <h3><Link className="text-link" href={`${back}/posts/${post.id}`}>{post.title}</Link></h3>
            <p className="body-copy">{post.body.slice(0, 300)}{post.body.length > 300 && "…"}</p>
            <Link href={`${back}/posts/${post.id}#discussion`}>{post.replyCount} {t("条回复")}</Link>
          </article>)}
          {canRead && <Pager base={discussionPage} cursor={before} more={postsNext} label="较早的群组讨论" />}
        </section>
      </div>
      {isMember && <aside className="panel stack compact" id="members">
        <h2>{t("群组成员")}</h2>
        {isManager && group.visibility === "APPLY" && <nav className="tabs search-tabs" aria-label={t("群成员状态")}>
          <Link href={membersTab} aria-current={membersView === "active" ? "page" : undefined}>{t("成员")}</Link>
          <Link href={queryLink(membersTab, "members", "pending")} aria-current={membersView === "pending" ? "page" : undefined}>{t("待审核")}</Link>
        </nav>}
        {isManager && actor && group.visibility === "PRIVATE" && <details><summary>{t("邀请成员")}</summary>
          <ActionForm actor={actor} command="groups/invite" back={back + "#members"}>
            <IdentityTag identity={actor.current} />
            <input type="hidden" name="id" value={id} />
            <label>{t("公开主页链接或身份 ID")}<input name="identityId" required maxLength={300} /></label>
            <button>{t("发送邀请")}</button>
          </ActionForm>
        </details>}
        {!members.length && <p className="muted">{t(isManager && membersView === "pending" ? "此页没有待审核申请。" : "此页没有成员。")}</p>}
        {members.map(({ identity, role, status }) => <div className="member-row" key={identity.id}>
          <p><Link href={`/profiles/${identity.id}`}>{identity.name}</Link></p>
          <span className="tag">{t(status === "PENDING" ? "待审核" : roleLabels[role])}</span>
          {isManager && actor && role !== "OWNER" && actor.current.id !== identity.id && (current?.role === "OWNER" || role === "MEMBER") && <details>
            <summary>{t("管理成员")}</summary>
            <ActionForm actor={actor} command="groups/members/manage" back={manageBack}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="identityId" value={identity.id} />
              {status === "PENDING" ? <>
                <button name="action" value="approve">{t("通过申请")}</button>
                <button name="action" value="reject" className="secondary">{t("拒绝申请")}</button>
              </> : <>
                <button name="action" value="remove" className="secondary">{t("移出群组")}</button>
                {current?.role === "OWNER" && <>
                  <button name="action" value={role === "ADMIN" ? "demote" : "promote"} className="secondary">{t(role === "ADMIN" ? "取消管理员" : "设为管理员")}</button>
                  <button name="action" value="transfer" className="secondary">{t("转交群主")}</button>
                </>}
              </>}
            </ActionForm>
          </details>}
        </div>)}
        <Pager base={membersPage} cursor={membersBefore} more={membersNext} label="查看更多" parameter="membersBefore" />
      </aside>}
    </div>
  </div>;
}
