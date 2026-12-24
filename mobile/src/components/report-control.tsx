import type { Actor } from "@/server/actor";
import type { ReportTarget } from "@/generated/prisma/client";
import { ActionForm, IdentityTag } from "@/components/action-form";
import { locale } from "@/server/locale";

export async function ReportControl({ actor, id, type, back }: { actor: Actor; id: string; type: ReportTarget; back: string }) {
  const { t } = await locale();
  return <details className="report-control">
    <summary>{t("举报")}</summary>
    <ActionForm actor={actor} command="reports/create" back={back}>
      <IdentityTag identity={actor.current} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="type" value={type} />
      <label>{t("举报理由")}<textarea rows={2} name="reason" minLength={5} maxLength={1200} required /></label>
      <button className="secondary">{t("提交举报")}</button>
    </ActionForm>
  </details>;
}
