import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { AuthorLine, Thread } from "@/components/threads";
import { ReportControl } from "@/components/report-control";
import { viewer } from "@/server/actor";
import { groupPostPage } from "@/server/groups";
import { RequestError } from "@/server/http";
import { locale } from "@/server/locale";

export default async function GroupPost({ params, searchParams }: {
  params: Promise<{ id: string; postId: string }>; searchParams: Promise<{ notice?: string; before?: string; comment?: string }>;
}) {
  const [{ id, postId }, { notice, before, comment }, actor, { t }] = await Promise.all([params, searchParams, viewer(), locale()]);
  const { group, post, comments, canComment, next } = await groupPostPage(id, postId, actor, before, comment).catch((error) => {
    if (error instanceof RequestError && error.status === 404) notFound();
    throw error;
  });
  return <div className="stack">
    <nav className="muted crumb"><Link href={`/groups/${group.id}`}>{group.name}</Link> / {t("群组讨论")}</nav>
    <article className="panel stack">
      <h1>{post.title}</h1><AuthorLine author={post.author} date={post.createdAt} />
      <p className="body-copy">{post.body}</p><Notice code={notice} />
      {actor && <ReportControl actor={actor} id={postId} type="GROUP_POST" back={`/groups/${id}/posts/${postId}`} />}
    </article>
    <section className="panel stack" id="discussion">
      <h2>{t("评论")}</h2>
      <Thread actor={actor} id={postId} comments={comments} command="groups/comments" back={`/groups/${id}/posts/${postId}#discussion`} closed={!canComment} />
      <Pager base={`/groups/${id}/posts/${postId}#discussion`} cursor={before} more={next} label="较早的评论" />
    </section>
  </div>;
}
