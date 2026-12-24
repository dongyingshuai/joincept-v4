import Link from "next/link";
import { FileText } from "lucide-react";
import { notFound } from "next/navigation";
import { ActionForm, Notice } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { PostInteractions } from "@/components/posts";
import { PostMediaViewer } from "@/components/post-media";
import { AuthorLine, Thread } from "@/components/threads";
import { DiscoveryVisit } from "@/components/discovery-visit";
import { ReportControl } from "@/components/report-control";
import { viewer } from "@/server/actor";
import { getPost, postTypes } from "@/server/community";
import { RequestError } from "@/server/http";
import { locale } from "@/server/locale";

export default async function PostDetail({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ notice?: string; before?: string; comment?: string }>;
}) {
  const [{ id }, actor, { t }, { notice, before, comment }] = await Promise.all([params, viewer(), locale(), searchParams]);
  const { post, comments, liked, saved, next } = await getPost(id, actor?.current.id, before, comment).catch((error) => {
    if (error instanceof RequestError && error.status === 404) notFound();
    throw error;
  });
  const back = `/posts/${id}`;

  return <div className="stack reading-page">
    {actor?.profile.personalizedDiscovery && <DiscoveryVisit id={id} kind="POST" identity={actor.current.id} revision={actor.revision} />}
    <nav className="crumb" aria-label={t("页面路径")}><Link href="/">{t("科研社区")}</Link></nav>
    <article className="panel stack article post-detail">
      <div className="row wrap"><span className="tag">{t(postTypes[post.kind])}</span><Link className="tag" href={`/?topic=${encodeURIComponent(post.topic)}`}>{post.topic}</Link></div>
      <h1>{post.title}</h1>
      <AuthorLine author={post.author} date={post.createdAt} />
      <Notice code={notice} />
      {post.kind === "QUESTION" && <span className="tag verified">{t(post.resolvedAt ? "提问者标记已解决" : post.replyCount ? "已有回答" : "待解答")}</span>}
      <p className="body-copy">{post.body}</p>
      {post.paper && <Link className="paper-attachment" href={`/papers/${post.paper.id}`}><FileText size={18} aria-hidden="true" /><span>{t("关联论文")} · {post.paper.title}</span></Link>}
      {post.imageId && <PostMediaViewer src={`/api/v1/media/${post.imageId}`} alt={t("帖文附件图片")} openLabel={t("查看大图")} closeLabel={t("关闭图片")} />}
      {actor && <PostInteractions actor={actor} post={post} liked={liked} saved={saved} />}
      {actor && <ReportControl actor={actor} id={id} type="POST" back={back} />}
      {actor?.current.id === post.author.id && <div className="row wrap">
        <Link className="button secondary" href={`/posts/new?edit=${id}`}>{t("编辑")}</Link>
        {post.kind === "QUESTION" && !post.resolvedAt && <ActionForm actor={actor} command="posts/resolve" back={back}>
          <button className="secondary" name="id" value={id}>{t("标记已解决")}</button>
        </ActionForm>}
        <details><summary>{t("删除动态")}</summary><ActionForm actor={actor} command="posts/withdraw" back="/">
          <button name="id" value={id}>{t("确认删除")}</button>
        </ActionForm></details>
      </div>}
    </article>
    <section className="panel stack" id="discussion">
      <h2>{t("评论")} <span className="muted">{post.replyCount}</span></h2>
      <Thread comments={comments} actor={actor} id={id} command="posts/comment" back={back + "#discussion"} />
      <Pager base={back + "#discussion"} cursor={before} more={next} label="较早的评论" />
    </section>
  </div>;
}
