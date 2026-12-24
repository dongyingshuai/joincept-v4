import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionForm, IdentityTag, Notice } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { queryLink } from "@/lib/links";
import { viewer, type Actor } from "@/server/actor";
import { parseReviewState, reviewLabels, reviewQueue, scopeLabels } from "@/server/claims";
import { RequestError } from "@/server/http";
import { locale } from "@/server/locale";
import { cursorPosition } from "@/server/pagination";

const staffPath = "/staff/verification";

async function Decision({ actor, id, command, status, back }: {
  actor: Actor; id: string; command: string; status: keyof typeof reviewLabels; back: string;
}) {
  if (status !== "PENDING" && status !== "APPROVED") return null;
  const { t } = await locale();
  return <ActionForm actor={actor} command={command} back={back}>
    <IdentityTag identity={actor.current} />
    <input type="hidden" name="id" value={id} />
    <label>{t("核验结论与理由")}<textarea name="reason" minLength={5} maxLength={950} required /></label>
    <div className="row wrap">
      {status === "APPROVED" ? <button name="status" value="REVOKED" className="secondary">{t("撤销认证")}</button> : <>
        <button name="status" value="APPROVED">{t("核验通过")}</button>
        <button name="status" value="REJECTED" className="secondary">{t("驳回")}</button>
      </>}
    </div>
  </ActionForm>;
}

type VerifyParams = { notice?: string; status?: string; claimsBefore?: string; verificationsBefore?: string };

export default async function Verify({ searchParams }: { searchParams: Promise<VerifyParams> }) {
  const [actor, { t }, params] = await Promise.all([viewer(), locale(), searchParams]);
  if (!actor) redirect("/login");
  const status = parseReviewState(params.status) ?? "PENDING";
  const claimsBefore = cursorPosition(params.claimsBefore) ? params.claimsBefore : undefined;
  const verificationsBefore = cursorPosition(params.verificationsBefore) ? params.verificationsBefore : undefined;
  const { claims, verifications, nextClaims, nextVerifications } = await reviewQueue(actor, { status, claimsBefore, verificationsBefore }).catch((error) => {
    if (error instanceof RequestError && error.status === 403) notFound();
    throw error;
  });
  const base = queryLink(staffPath, "status", status);
  const claimsBase = verificationsBefore ? queryLink(base, "verificationsBefore", verificationsBefore) : base;
  const verificationsBase = claimsBefore ? queryLink(base, "claimsBefore", claimsBefore) : base;
  const back = verificationsBefore ? queryLink(verificationsBase, "verificationsBefore", verificationsBefore) : verificationsBase;
  return <div className="stack staff-page">
    <section className="panel stack staff-queue">
      <h1>{t("核验后台")}</h1>
      <Notice code={params.notice} />
      <nav className="tabs search-tabs" aria-label={t("核验状态")}>
        {Object.entries(reviewLabels).map(([key, label]) => <Link key={key} href={queryLink(staffPath, "status", key)} prefetch={false}
          aria-current={key === status ? "page" : undefined}>{t(label)}</Link>)}
      </nav>
      <h2>{t("论文作者认领")}</h2>
      {!claims.length && <p className="muted">{t("本页没有论文认领记录。")}</p>}
      {claims.map((claim) => <details className="review-row" key={claim.id}>
        <summary>{claim.applicantName} · {claim.paper.title} · {t(reviewLabels[claim.status])}</summary>
        <p><Link href={`/papers/${claim.paper.id}`}>{claim.paper.doi || claim.paper.title}</Link> · {claim.paperAuthor.position}. {claim.paperAuthor.name}</p>
        <p className="body-copy">{claim.evidence}</p>
        <Decision actor={actor} id={claim.id} command="staff/claims/decide" status={claim.status} back={back} />
      </details>)}
      <Pager base={claimsBase} cursor={claimsBefore} more={nextClaims ?? null} label="更多论文认领" parameter="claimsBefore" />
    </section>
    <section className="panel stack">
      <h2>{t("学术资料核验")}</h2>
      {!verifications.length && <p className="muted">{t("本页没有学术资料核验记录。")}</p>}
      {verifications.map((record) => <details className="review-row" key={record.id}>
        <summary>{t(scopeLabels[record.scope])} · {record.statement} · {t(reviewLabels[record.status])}</summary>
        <p className="body-copy">{record.evidence}</p>
        <Decision actor={actor} id={record.id} command="staff/verifications/decide" status={record.status} back={back} />
      </details>)}
      <Pager base={verificationsBase} cursor={verificationsBefore} more={nextVerifications ?? null} label="更多资料核验" parameter="verificationsBefore" />
    </section>
  </div>;
}
