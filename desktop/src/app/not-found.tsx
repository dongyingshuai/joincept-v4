import Link from "next/link";
import { locale } from "@/server/locale";

export default async function NotFound() {
  const { t } = await locale();
  return <section className="panel stack">
    <h1>{t("内容不可访问")}</h1>
    <p className="muted">{t("请检查链接或返回社区。")}</p>
    <div><Link className="button secondary" href="/">{t("返回首页")}</Link></div>
  </section>;
}
