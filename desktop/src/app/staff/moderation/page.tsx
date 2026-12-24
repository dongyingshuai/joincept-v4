import { notFound, redirect } from "next/navigation";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { viewer } from "@/server/actor";
import { RequestError } from "@/server/http";
import { locale } from "@/server/locale";
import { moderationQueue, targetLabels } from "@/server/moderation";

export default async function Moderation({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const [actor, { t }, { notice }] = await Promise.all([viewer(), locale(), searchParams]);
  if (!actor) redirect("/login");
  const { reports, appeals } = await moderationQueue(actor).catch((error) => {
    if (error instanceof RequestError && error.status === 403) notFound();
    throw error;
  });
  return <div className="stack staff-page">
    <section className="panel stack staff-queue">
      <div className="row wrap"><h1>{t("内容审核后台")}</h1><IdentityTag identity={actor.current} /></div>
      <Notice code={notice} />
      <h2>{t("待处理举报")}</h2>
      {!reports.length && <p className="muted">{t("暂无待处理举报。")}</p>}
      {reports.map((item) => <details className="review-row" key={item.id}>
        <summary>{t(targetLabels[item.targetType])}{item.sensitive && ` · ${t("私有内容")}`}</summary>
        <h3>{t("举报说明")}</h3><p className="body-copy">{item.reason}</p>
        <h3>{t("被举报内容")}</h3>
        <p className="body-copy">{item.targetText ?? t("原内容已不可用。")}</p>
        <ActionForm actor={actor} command="staff/reports/decide" back="/staff/moderation">
          <input type="hidden" name="id" value={item.id} />
          <label>{t("处置理由（受影响的作者可见）")}<textarea name="reason" rows={2} minLength={5} maxLength={1200} required /></label>
          <div className="row wrap">
            <button name="outcome" value="DISMISS" className="secondary">{t("驳回举报")}</button>
            {item.targetText !== null && <button name="outcome" value="RESTRICT">{t("限制内容")}</button>}
          </div>
        </ActionForm>
      </details>)}
    </section>
    <section className="panel stack">
      <h2>{t("待复核申诉")}</h2>
      {!appeals.length && <p className="muted">{t("暂无可处理的申诉。")}</p>}
      {appeals.map((item) => <details className="review-row" key={item.id}>
        <summary>{t(targetLabels[item.targetType])}</summary>
        <h3>{t("申诉说明")}</h3><p className="body-copy">{item.explanation}</p>
        <h3>{t("原处置与内容")}</h3>
        <p className="body-copy">{item.reason}</p>
        <p className="body-copy">{item.targetText ?? t("原内容已不可用。")}</p>
        <ActionForm actor={actor} command="staff/appeals/decide" back="/staff/moderation">
          <input type="hidden" name="id" value={item.id} />
          <label>{t("复核理由（申诉者可见）")}<textarea name="reason" rows={2} minLength={5} maxLength={1200} required /></label>
          <div className="row wrap">
            <button name="status" value="UPHELD" className="secondary">{t("维持处置")}</button>
            {item.targetText !== null && <button name="status" value="REVERSED">{t("撤销并恢复内容")}</button>}
          </div>
        </ActionForm>
      </details>)}
    </section>
  </div>;
}
