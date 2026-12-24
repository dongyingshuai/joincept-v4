import Link from "next/link";
import { redirect } from "next/navigation";
import { IdentityTag } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { PostList } from "@/components/posts";
import { viewer } from "@/server/actor";
import { feedPage } from "@/server/community";
import { savedPapers } from "@/server/discovery";
import { locale } from "@/server/locale";

export default async function Saved({ searchParams }: { searchParams: Promise<{ before?: string; papersBefore?: string }> }) {
  const [actor, { t }, { before, papersBefore }] = await Promise.all([viewer(), locale(), searchParams]);
  if (!actor) redirect("/login");
  const [page, papers] = await Promise.all([
    feedPage({ tab: "saved", identityId: actor.current.id, before }),
    savedPapers(actor.current.id, papersBefore),
  ]);
  return <section className="panel stack">
    <div className="row wrap"><h1>{t("我的收藏")}</h1><IdentityTag identity={actor.current} /></div>
    <PostList items={page.items} empty="当前身份还没有收藏。" />
    <Pager base="/saved" cursor={before} more={page.next} label="更多收藏" />
    <section className="stack">
      <h2>{t("收藏的论文")}</h2>
      {papers.items.length > 0 ? <ul className="stack">{papers.items.map(paper =>
        <li key={paper.id}><Link href={`/papers/${paper.id}`}>{paper.title}</Link></li>)}</ul> :
        <p className="muted">{t("当前身份还没有收藏论文。")}</p>}
      <Pager base="/saved" cursor={papersBefore} more={papers.next} parameter="papersBefore" label="更多收藏论文" />
    </section>
  </section>;
}
