import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { ImageField } from "@/components/post-media";
import { viewer } from "@/server/actor";
import { getPost, postTypes } from "@/server/community";
import { RequestError } from "@/server/http";
import { locale } from "@/server/locale";

export default async function Editor({ searchParams }: { searchParams: Promise<{ edit?: string; notice?: string }> }) {
  const [{ edit, notice }, actor, { t }] = await Promise.all([searchParams, viewer(), locale()]);
  if (!actor) redirect("/login");
  if (!actor.current.name) redirect("/settings/identities");
  const existing = edit ? await getPost(edit, actor.current.id).catch((error) => {
    if (error instanceof RequestError && error.status === 404) notFound();
    throw error;
  }) : null;
  const post = existing?.post;
  if (post && post.author.id !== actor.current.id) notFound();
  return <section className="panel stack editor">
    <header className="editor-heading stack"><h1>{t(post ? "编辑动态" : "发布动态")}</h1>
      <div className="row wrap"><span className="muted">{t("将以此身份发布")}</span><IdentityTag identity={actor.current} /></div>
    </header>
    <Notice code={notice} />
    <ActionForm actor={actor} command="posts/save" back={edit ? `/posts/new?edit=${edit}` : "/posts/new"} className="stack editor-fields" multipart>
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className="form-grid">
        <label>{t("类型")}<select name="kind" aria-label={t("类型")} defaultValue={post?.kind}>{Object.entries(postTypes).map(([value, label]) => <option value={value} key={value}>{t(label)}</option>)}</select></label>
        <label>{t("学科或话题")}<input name="topic" defaultValue={post?.topic} maxLength={32} required placeholder={t("如 计算生物学")} /></label>
      </div>
      <label>{t("标题")}<input name="title" defaultValue={post?.title} minLength={3} maxLength={160} required /></label>
      <label>{t("正文")}<textarea name="body" defaultValue={post?.body} rows={9} maxLength={8000} required /></label>
      <div className="form-grid editor-attachments">
        <div className="stack attachment-fields">
          <label>{t("关联论文 DOI（选填）")}<input name="doi" defaultValue={post?.paper?.doi ?? ""} maxLength={250} placeholder="10.XXXX/XXXXX" /></label>
          <p className="muted"><Link href="/papers">{t("可在论文库查找或导入 DOI")}</Link></p>
        </div>
        <ImageField label={t("图片（选填，最多 5 MB）")} alt={t("待上传图片预览")} />
      </div>
      <div className="row wrap editor-submit"><Link className="button secondary" href={post ? `/posts/${post.id}` : "/"}>{t("取消")}</Link><button>{t(post ? "保存修改" : "发布")}</button></div>
    </ActionForm>
  </section>;
}
