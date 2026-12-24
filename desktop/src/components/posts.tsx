import Image from "next/image";
import Link from "next/link";
import { Bookmark, FileText, MessageCircle, MessagesSquare, ThumbsUp } from "lucide-react";
import type { Actor } from "@/server/actor";
import { postTypes, type PublicPost } from "@/server/community";
import { locale } from "@/server/locale";
import { ActionForm, IdentityTag } from "@/components/action-form";
import { AuthorLine } from "@/components/threads";

export async function PostImage({ id }: { id: string }) {
  const { t } = await locale();
  return <Image className="post-image" src={`/api/v1/media/${id}`} alt={t("帖文附件图片")} width={1000} height={620} unoptimized />;
}

export async function PostList({ items, empty, action, display, topicTab, interaction }: {
  items: PublicPost[];
  empty?: string;
  action?: { href: string; label: string };
  display?: "grid" | "feed";
  topicTab?: string;
  interaction?: { actor: Actor; back: string; state: { liked: Set<string>; saved: Set<string> } };
}) {
  const { t } = await locale();
  const home = display === "feed";
  return <div className={`post-list${display ? " card-grid" : ""}${home ? " home-post-list" : ""}`}>
    {items.length === 0 && <div className="empty empty-actions">
      <MessagesSquare size={24} className="empty-icon" aria-hidden="true" /><p>{t(empty || "暂时没有内容。")}</p>
      {action && <Link className="button secondary" href={action.href}>{t(action.label)}</Link>}
    </div>}
    {items.map((post) => <article className="post-preview stack" key={post.id}>
      {post.imageId && <Link className="post-cover" href={`/posts/${post.id}`} aria-label={`${t("查看动态图片")} · ${post.title}`}><PostImage id={post.imageId} /></Link>}
      <div className="post-preview-body stack">
        <div className="row wrap post-topics">
          <span className={`tag post-kind ${post.kind === "QUESTION" ? "question-tag" : ""}`}>{t(postTypes[post.kind])}</span>
          <Link className="tag" href={`/?${topicTab ? `tab=${topicTab}&` : ""}topic=${encodeURIComponent(post.topic)}`}>#{post.topic}</Link>
          {home && post.kind === "QUESTION" && <span className={`tag ${post.replyCount || post.resolvedAt ? "question-answered" : "question-tag"}`}>
            {t(post.resolvedAt ? "提问者标记已解决" : post.replyCount ? "已有回答" : "待解答")}
          </span>}
        </div>
        <h2><Link className="text-link" href={`/posts/${post.id}`}>{post.title}</Link></h2>
        <p className="body-copy preview-copy">{post.body.slice(0, 350)}{post.body.length > 350 ? "…" : ""}</p>
        {post.paper && <Link className="paper-attachment" href={`/papers/${post.paper.id}`}><FileText size={16} aria-hidden="true" /><span>{t("关联论文")} · {post.paper.title}</span></Link>}
        <AuthorLine author={post.author} date={post.createdAt} />
        <div className="row wrap post-metrics muted">
          {interaction ? <PostControls actor={interaction.actor} post={post} liked={interaction.state.liked.has(post.id)} saved={interaction.state.saved.has(post.id)} back={interaction.back} refreshOnSuccess /> : <span><ThumbsUp size={16} aria-hidden="true" />{post.likeCount}</span>}
          <Link href={`/posts/${post.id}#discussion`}><MessageCircle size={16} aria-hidden="true" />{post.replyCount} {t("评论")}</Link>
        </div>
      </div>
    </article>)}
  </div>;
}

export async function PostInteractions({ actor, post, saved, liked }: { actor: Actor; post: PublicPost; saved: boolean; liked: boolean }) {
  return <div className="row wrap post-engagement">
    <IdentityTag identity={actor.current} />
    <PostControls actor={actor} post={post} saved={saved} liked={liked} back={`/posts/${post.id}`} />
  </div>;
}

async function PostControls({ actor, post, saved, liked, back, refreshOnSuccess }: { actor: Actor; post: PublicPost; saved: boolean; liked: boolean; back: string; refreshOnSuccess?: boolean }) {
  const { t } = await locale();
  return <>
    <ActionForm actor={actor} command="posts/like" back={back} refreshOnSuccess={refreshOnSuccess}>
      <input type="hidden" name="id" value={post.id} />
      <button className="secondary" aria-pressed={liked} name="active" value={String(!liked)}><ThumbsUp size={16} aria-hidden="true" />{t(liked ? "取消点赞" : "点赞")} {post.likeCount}</button>
    </ActionForm>
    <ActionForm actor={actor} command="posts/bookmark" back={back} refreshOnSuccess={refreshOnSuccess}>
      <input type="hidden" name="id" value={post.id} />
      <button className="secondary" aria-pressed={saved} name="active" value={String(!saved)}><Bookmark size={16} aria-hidden="true" />{t(saved ? "取消收藏" : "收藏")}</button>
    </ActionForm>
  </>;
}
