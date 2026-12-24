import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { caseLink, queryLink } from "@/lib/links";
import { viewer } from "@/server/actor";
import { RequestError } from "@/server/http";
import { locale } from "@/server/locale";
import { appealLabels, caseHistory, targetLabels } from "@/server/moderation";
import { cursorPosition } from "@/server/pagination";

type CaseParams = { notice?: string; report?: string; restriction?: string; reportsBefore?: string; restrictionsBefore?: string };

export default async function Cases({ searchParams }: { searchParams: Promise<CaseParams> }) {
  const [actor, { t }, params] = await Promise.all([viewer(), locale(), searchParams]);
  if (!actor) redirect("/login");
  const { report, restriction, notice } = params;
  const reportsBefore = cursorPosition(params.reportsBefore) ? params.reportsBefore : undefined;
  const restrictionsBefore = cursorPosition(params.restrictionsBefore) ? params.restrictionsBefore : undefined;
  const { reports, restrictions, nextReports, nextRestrictions } = await caseHistory(actor, {
    report, restriction, reportsBefore, restrictionsBefore,
  }).catch((error) => {
    if (error instanceof RequestError && error.status === 404) notFound();
    throw error;
  });
  const reportsBase = restrictionsBefore ? queryLink("/cases", "restrictionsBefore", restrictionsBefore) : "/cases";
  const restrictionsBase = reportsBefore ? queryLink("/cases", "reportsBefore", reportsBefore) : "/cases";
  return <div className="stack">
    <section className="panel stack">
      <div className="row wrap section-heading">
        <div className="row wrap"><h1>{t("举报与申诉")}</h1><IdentityTag identity={actor.current} /></div>
        <Link href="/inbox">{t("消息中心")}</Link>
      </div>
      <Notice code={notice} />
      {(report || restriction) && <Link href="/cases">{t("查看全部举报与申诉")}</Link>}
      {!restriction && <>
        <h2 id="reports">{t("我提交的举报")}</h2>
        {!reports.length && <p className="muted">{t(reportsBefore ? "本页没有举报记录。" : "当前身份无举报记录。")}</p>}
        {reports.map((report) => <div className="paper-row stack" key={report.id} id={`report-${report.id}`}>
          <strong>{t(targetLabels[report.targetType])} · {t(report.action ? "已处理" : "待处理")}</strong>
          <p className="body-copy">{report.reason}</p>
        </div>)}
        <Pager base={`${reportsBase}#reports`} cursor={reportsBefore} more={nextReports} label="较早的举报" parameter="reportsBefore" />
      </>}
    </section>
    {!report && <section className="panel stack">
      <h2 id="restrictions">{t("涉及我的处置")}</h2>
      {!restrictions.length && <p className="muted">{t(restrictionsBefore ? "本页没有处置记录。" : "当前身份无处置记录。")}</p>}
      {restrictions.map((action) => <article key={action.id} id={`restriction-${action.id}`} className="paper-row stack">
        <div className="row wrap">
          <strong>{t(targetLabels[action.report.targetType])}</strong>
          <span className="tag">{t(action.appeal ? appealLabels[action.appeal.status] : "内容受限")}</span>
        </div>
        <p className="body-copy">{action.reason}</p>
        {action.appeal?.resolution && <p className="body-copy">{action.appeal.resolution}</p>}
        {!action.appeal && <details>
          <summary>{t("提出申诉")}</summary>
          <ActionForm actor={actor} command="cases/appeal" back={caseLink("restriction", action.id)}>
            <input type="hidden" name="id" value={action.id} />
            <label>{t("申诉理由")}<textarea name="reason" rows={3} minLength={5} maxLength={1200} required /></label>
            <button>{t("提交申诉")}</button>
          </ActionForm>
        </details>}
      </article>)}
      <Pager base={`${restrictionsBase}#restrictions`} cursor={restrictionsBefore} more={nextRestrictions} label="较早的处置" parameter="restrictionsBefore" />
    </section>}
  </div>;
}
