import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { locale } from "@/server/locale";
import { queryLink } from "@/lib/links";

export async function Pager({ base, cursor, more, label, parameter = "before" }: {
  base: string; cursor?: string; more: string | null; label: string; parameter?: string;
}) {
  if (!cursor && !more) return null;
  const { t } = await locale();
  return <nav className="pager" aria-label={t("列表分页")}>
    {cursor && <Link className="button secondary" href={base}><ArrowUp size={15} />{t("返回第一页")}</Link>}
    {more && <Link className="button secondary" href={queryLink(base, parameter, more)}><ArrowDown size={15} />{t(label)}</Link>}
  </nav>;
}

export async function NumberedPager({ base, page, next, label }: { base: string; page: number; next: number | null; label: string }) {
  if (page === 1 && !next) return null;
  const { t } = await locale();
  return <nav className="pager" aria-label={t(label)}>
    {page > 1 && <Link className="button secondary" href={page === 2 ? base : queryLink(base, "page", String(page - 1))}>{t("上一页")}</Link>}
    {next && <Link className="button secondary" href={queryLink(base, "page", String(next))}>{t("下一页")}</Link>}
  </nav>;
}
