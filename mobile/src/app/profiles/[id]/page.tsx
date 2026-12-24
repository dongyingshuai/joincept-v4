import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GraduationCap, UserRound } from "lucide-react";
import { ActionForm, identityLabel, IdentityTag, Notice } from "@/components/action-form";
import { PaperList } from "@/components/papers";
import { verifiedPapers } from "@/server/papers";
import { Pager } from "@/components/pager";
import { PostList } from "@/components/posts";
import { queryLink } from "@/lib/links";
import { lookupProfile } from "@/server/profiles";
import { viewer } from "@/server/actor";
import { feedPage, socialGraph } from "@/server/community";
import { RequestError } from "@/server/http";
import { locale } from "@/server/locale";
import { cursorPosition } from "@/server/pagination";

export default async function Profile({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ notice?: string; before?: string; papersPage?: string }>;
}) {
  const [{ id }, { t }, actor, paramsQuery] = await Promise.all([params, locale(), viewer(), searchParams]);
  const before = cursorPosition(paramsQuery.before) ? paramsQuery.before : undefined;
  const profile = await lookupProfile(id).catch((error) => {
    if (error instanceof RequestError && error.status === 404) notFound();
    throw error;
  });
  const [posts, social, papers] = await Promise.all([
    feedPage({ authorId: id, before }),
    socialGraph(id, actor?.current.id),
    profile.kind === "ACADEMIC" ? verifiedPapers(id, paramsQuery.papersPage, 12) : null,
  ]);
  const path = `/profiles/${id}`;
  const publicationsBase = before ? queryLink(path, "before", before) : path;
  const paperPage = papers && papers.page > 1 ? String(papers.page) : undefined;
  const activityBase = paperPage ? queryLink(path, "papersPage", paperPage) : path;
  const back = paperPage ? queryLink(publicationsBase, "papersPage", paperPage) : publicationsBase;

  const academic = profile.kind === "ACADEMIC";
  return <div className={`stack profile-page ${academic ? "academic-profile" : "community-profile"}`}>
    <section className="panel stack profile">
      <div className="row wrap profile-heading">
        <span className="avatar">{profile.avatarId
          ? <Image src={`/api/v1/media/${profile.avatarId}`} alt="" width={58} height={58} unoptimized />
          : academic ? <GraduationCap size={31} aria-hidden="true" /> : <UserRound size={29} aria-hidden="true" />}</span>
        <div className="profile-title stack">
          <span className={`identity-tag ${academic ? "academic" : "community"}`}>{t(identityLabel(profile.kind))}</span>
          <h1>{profile.name}</h1>
          {"institution" in profile && (profile.institution || profile.field) && <p className="row wrap profile-affiliation muted">
            {profile.institution && <span>{profile.institution}</span>}
            {profile.field && <span>{profile.field}</span>}
          </p>}
        </div>
      </div>
      <Notice code={paramsQuery.notice} />
      {profile.bio && <p className="body-copy">{profile.bio}</p>}
      {"institution" in profile && <dl className="facts">
        <dt>{t("资料状态")}</dt><dd>{t("本人填写")}
          {"verifiedIdentity" in profile && profile.verifiedIdentity && <span className="tag verified">{t("学术身份已核验")}</span>}
          {"verifiedInstitution" in profile && profile.verifiedInstitution && <span className="tag verified">{t("机构已核验")}</span>}
        </dd>
        {profile.orcid && <><dt>ORCID</dt><dd><a href={`https://orcid.org/${profile.orcid}`} rel="noreferrer">{profile.orcid}</a> {t("本人填写")}</dd></>}
      </dl>}
      {actor?.current.name && actor.current.id !== id && <div className="row wrap">
        <IdentityTag identity={actor.current} />
        <ActionForm actor={actor} command="profiles/follow" back={back}>
          <input type="hidden" name="id" value={id} />
          <button className="secondary" name="active" value={String(!social.isFollowing)}>{t(social.isFollowing ? "取消关注" : "关注")}</button>
        </ActionForm>
        <Link className="button secondary" href={`/messages/${id}`}>{t("私信")}</Link>
      </div>}
      {social.canViewConnections && <div className="row wrap social-details">
        {([["following", "关注"], ["followers", "粉丝"]] as const).map(([type, label]) =>
          <details key={type}><summary>{t(label)}</summary>
            <ul>{social[type].slice(0, 8).map((person) => <li key={person.id}><Link href={`/profiles/${person.id}`}>{person.name}</Link></li>)}</ul>
            {!social[type].length && <p className="muted">{t("暂无记录")}</p>}
            {social[type].length > 8 && <Link href={`/profiles/${id}/connections?type=${type}`}>{t(type === "following" ? "查看全部关注" : "查看全部粉丝")}</Link>}
          </details>
        )}
      </div>}
    </section>
    {papers && <section className="panel stack publication-panel">
      <h2 id="publications">{t("已核验论文")}</h2>
      <PaperList items={papers.items} empty={paperPage ? "本页没有已核验论文。" : "该身份暂无已核验论文。"} />
      <Pager base={`${publicationsBase}#publications`} cursor={paperPage}
        more={papers.next ? String(papers.next) : null} label="更多核验论文" parameter="papersPage" />
    </section>}
    <section className="panel feed-panel">
      <h2 id="activity" className="section-bar">{t("科研动态")}</h2>
      <PostList display={academic || !posts.items.length ? undefined : "grid"} items={posts.items} />
      <Pager base={`${activityBase}#activity`} cursor={before} more={posts.next} label="较早的动态" />
    </section>
  </div>;
}
