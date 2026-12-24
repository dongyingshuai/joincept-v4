import Link from "next/link";
import { Search } from "lucide-react";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { NumberedPager } from "@/components/pager";
import { PaperList } from "@/components/papers";
import { queryLink } from "@/lib/links";
import { viewer } from "@/server/actor";
import { normalizeDoi } from "@/server/doi";
import { paperLibrary } from "@/server/papers";
import { locale } from "@/server/locale";

export default async function Papers({ searchParams }: { searchParams: Promise<{ q?: string; notice?: string; page?: string }> }) {
  const [query, actor, { t }] = await Promise.all([searchParams, viewer(), locale()]);
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 250) : "";
  const doi = normalizeDoi(q);
  const { items, page, next } = await paperLibrary(q, query.page);
  const base = q ? queryLink("/papers", "q", q) : "/papers";
  const back = page > 1 ? queryLink(base, "page", String(page)) : base;
  return <div className="stack directory-page">
    <section className="panel stack directory-heading paper-directory-heading">
      <h1>{t("论文库")}</h1>
      <form className="search-form" action="/papers">
        <input aria-label={t("论文检索")} name="q" defaultValue={q} placeholder={t("搜索 DOI、标题或作者")} maxLength={250} />
        <button><Search size={16} />{t("搜索")}</button>
      </form>
      <Notice code={query.notice} />
      {actor?.current.name ? <details open={Boolean(doi && !items.length)}>
        <summary>{t("从 Crossref 导入 DOI")}</summary>
        <ActionForm actor={actor} command="papers/import" back={back}>
          <IdentityTag identity={actor.current} />
          <label>DOI<input name="doi" defaultValue={doi ?? ""} maxLength={250} required /></label>
          <button>{t("查找并导入")}</button>
        </ActionForm>
      </details> : <Link href={actor ? "/settings/identities" : "/login"}>{t(actor ? "设置公开资料后可导入 DOI" : "登录后可导入 DOI")}</Link>}
    </section>
    <section className="panel stack">
      <h2 id="paper-results">{t(q ? "检索结果" : "最近入库")}</h2>
      <PaperList items={items} />
      <NumberedPager base={`${base}#paper-results`} page={page} next={next} label="论文结果分页" />
    </section>
  </div>;
}
