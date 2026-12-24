import Link from "next/link";
import { notFound } from "next/navigation";
import { Pager } from "@/components/pager";
import { viewer } from "@/server/actor";
import { socialPage } from "@/server/community";
import { RequestError } from "@/server/http";
import { locale } from "@/server/locale";
import { lookupProfile } from "@/server/profiles";

export default async function Connections({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ type?: string; before?: string }>;
}) {
  const [{ id }, search, { t }, actor] = await Promise.all([params, searchParams, locale(), viewer()]);
  const type = search.type === "following" ? "following" : "followers";
  const profile = await lookupProfile(id).catch((error) => {
    if (error instanceof RequestError && error.status === 404) notFound();
    throw error;
  });
  const { items, next, canView } = await socialPage(id, type, search.before, actor?.current.id);
  if (!canView) notFound();
  const base = `/profiles/${id}/connections`;
  return <section className="panel stack">
    <Link href={`/profiles/${id}`}>{profile.name}</Link>
    <h1>{t(type === "followers" ? "粉丝" : "关注")}</h1>
    <nav className="tabs search-tabs" aria-label={t("社交关系")}>
      <Link href={`${base}?type=followers`} aria-current={type === "followers" ? "page" : undefined}>{t("粉丝")}</Link>
      <Link href={`${base}?type=following`} aria-current={type === "following" ? "page" : undefined}>{t("关注")}</Link>
    </nav>
    {!items.length && <p className="muted">{t("暂无记录")}</p>}
    {items.map((person) => <div className="inbox-row row" key={person.id}><Link href={`/profiles/${person.id}`}>{person.name}</Link></div>)}
    <Pager base={`${base}?type=${type}`} cursor={search.before} more={next} label="查看更多" />
  </section>;
}
