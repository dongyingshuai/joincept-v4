import Link from "next/link";
import { BookOpen, ExternalLink } from "lucide-react";
import type { PublicPaper } from "@/server/papers";
import { locale } from "@/server/locale";

export async function PaperByline({ authors }: { authors: PublicPaper["authors"] }) {
  const { t } = await locale();
  if (!authors.length) return <p className="muted">{t("来源未提供作者信息")}</p>;
  const preview = authors.slice(0, 6);
  const truncated = preview.length < authors.length;
  return <div className="paper-byline">
    <p className="body-copy">{preview.map((author) => author.name).join(" · ")}{truncated && " · …"}</p>
    {(truncated || authors.some((author) => author.affiliation)) && <details>
      <summary>{t("查看全部署名")} · {authors.length} {t("位作者")}</summary>
      <ol className="paper-author-list" aria-label={t("元数据署名与机构")} tabIndex={0}>
        {authors.map((author) => <li key={author.id} value={author.position}>
          <span>{author.name}</span>
          {author.affiliation && <small className="muted">{author.affiliation}</small>}
        </li>)}
      </ol>
    </details>}
  </div>;
}

export async function PaperList({ items, empty = "未找到匹配论文。" }: { items: PublicPaper[]; empty?: string }) {
  const { t } = await locale();
  return <div className="paper-list">
    {!items.length && <p className="muted">{t(empty)}</p>}
    {items.map((paper) => <article className="paper-row stack" key={paper.id}>
      <span className="row muted"><BookOpen size={16} />{paper.journal || paper.source} {paper.publishedOn && `· ${paper.publishedOn}`}</span>
      <h2 className="paper-title"><Link className="text-link" href={`/papers/${paper.id}`}>{paper.title}</Link></h2>
      <p className="muted">{paper.authors.slice(0, 5).map((author) => author.name).join(" · ")}{paper.authors.length > 5 && " · …"}</p>
      {paper.originalUrl && <a className="doi-link" href={paper.originalUrl} target="_blank" rel="noreferrer">{paper.doi}<ExternalLink size={13} /></a>}
    </article>)}
  </div>;
}
