import Link from "next/link";
import { NumberedPager } from "@/components/pager";
import { PaperList } from "@/components/papers";
import { PostList } from "@/components/posts";
import { SearchForm } from "@/components/search-form";
import { locale } from "@/server/locale";
import { groupTypes } from "@/server/groups";
import { parseSearchType, searchSite, searchTypes } from "@/server/search";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string; page?: string }> }) {
  const [params, { t }] = await Promise.all([searchParams, locale()]);
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 250) : "";
  const type = parseSearchType(params.type);
  const { results, next, page, total } = await searchSite(query, type, params.page);
  const hasResults = Object.values(results).some((list) => list.length > 0);
  const searchPath = `/search?q=${encodeURIComponent(query)}&type=${type}`;

  return <div className="stack directory-page">
    <section className="panel stack directory-heading search-page-heading">
      <h1>{t("全站搜索")}</h1>
      <SearchForm key={`${type}:${query}`} query={query} type={type} labels={{
        field: t("搜索关键词"), placeholder: t("搜索动态、论文、学者、群组或话题"), submit: t("搜索"), suggestions: t("搜索建议"),
        papers: t("论文"), academics: t("学者"), groups: t("群组"),
      }} />
      <nav className="tabs search-tabs" aria-label={t("搜索类型")}>
        {Object.entries(searchTypes).map(([key, label]) => <Link key={key} aria-current={type === key ? "page" : undefined} href={`/search?q=${encodeURIComponent(query)}&type=${key}`}>{t(label)}</Link>)}
      </nav>
      {query && !hasResults && <p className="search-feedback muted">{t(total ? "本页没有公开结果。" : "没有匹配的公开结果。")}</p>}
      {query && total !== undefined && total > 0 && <p className="search-feedback muted">{t(`共 ${total} 条公开结果`)}</p>}
    </section>
    {results.posts.length > 0 && <section className="panel feed-panel"><h2 className="section-bar">{t("动态")}</h2><PostList items={results.posts} /></section>}
    {results.questions.length > 0 && <section className="panel feed-panel"><h2 className="section-bar">{t("提问")}</h2><PostList items={results.questions} /></section>}
    {results.papers.length > 0 && <section className="panel stack"><h2>{t("论文")}</h2><PaperList items={results.papers} /></section>}
    {results.academics.length > 0 && <section className="panel stack">
      <h2>{t("学者")}</h2>
      {results.academics.map((profile) => <article className="paper-row stack" key={profile.id}>
        <Link href={`/profiles/${profile.id}`}>{profile.name}</Link><p className="muted">{[profile.institution, profile.field].filter(Boolean).join(" · ")}</p>
      </article>)}
    </section>}
    {results.groups.length > 0 && <section className="panel stack">
      <h2>{t("群组")}</h2>
      {results.groups.map((group) => <article className="paper-row stack" key={group.id}>
        <Link href={`/groups/${group.id}`}>{group.name}</Link>
        <p className="muted">{t(groupTypes[group.visibility])} · {group.topic}</p>
      </article>)}
    </section>}
    {results.topics.length > 0 && <section className="panel stack">
      <h2>{t("话题")}</h2>
      <div className="row wrap">{results.topics.map((topic) => <Link className="tag" key={topic.name} href={`/?topic=${encodeURIComponent(topic.name)}`}>{topic.name} · {topic.count}</Link>)}</div>
    </section>}
    {query && <NumberedPager base={searchPath} page={page} next={next} label="搜索结果分页" />}
  </div>;
}
