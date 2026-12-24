import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, identityLabel, IdentityTag, Notice } from "@/components/action-form";
import { ownIdentities, viewer } from "@/server/actor";
import { myVerifications, reviewLabels, scopeLabels } from "@/server/claims";
import { locale } from "@/server/locale";

export default async function Identities({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const [actor, { t }, { notice }] = await Promise.all([viewer(), locale(), searchParams]);
  if (!actor) redirect("/login");
  const { current, options } = await ownIdentities(actor);
  const academic = actor.profile.academicProfile;
  const verifications = academic ? await myVerifications(actor) : [];
  const community = actor.profile.communityProfile;

  return <div className="stack account-page">
    <section className="panel stack identity-settings-heading">
      <div className="row wrap"><h1>{t("身份管理")}</h1><IdentityTag identity={current} /></div>
      <p className="muted">{t("切换影响接下来使用的身份。每个身份拥有独立的公开主页与活动。")}</p>
      <Notice code={notice} />
      <div className="row wrap">
        {options.filter((option) => option.kind !== current.kind).map((option) => (
          <ActionForm key={option.kind} actor={actor} command="identity/switch" back="/settings/identities">
            <button className="secondary" name="kind" value={option.kind}>{t("切换至")}{t(identityLabel(option.kind))}</button>
          </ActionForm>
        ))}
        {current.name && <Link href={`/profiles/${current.id}`}>{t("查看当前公开主页")}</Link>}
      </div>
    </section>
    <section className="panel stack">
      <h2>{t("编辑当前公开资料")}</h2>
      <ActionForm actor={actor} command="profiles/edit" back="/settings/identities" multipart>
        <label>{t(current.kind === "ACADEMIC" ? "真实姓名" : "社区昵称")}<input name="name" defaultValue={current.name ?? ""} minLength={2} maxLength={70} required /></label>
        <label>{t("简介")}<textarea name="bio" defaultValue={(academic ?? community)?.bio ?? ""} maxLength={700} rows={3} /></label>
        {academic && <>
          <label>{t("机构")}<input name="institution" defaultValue={academic.institution} maxLength={120} /></label>
          <label>{t("研究方向")}<input name="field" defaultValue={academic.field} maxLength={120} /></label>
          <label>ORCID<input name="orcid" defaultValue={academic.orcid ?? ""} placeholder="0000-0000-0000-0000" maxLength={19} /></label>
          <p className="muted">{t("资料由你填写。逐篇作者资格须通过核验。")}</p>
        </>}
        <label>{t("公开头像（选填，最多 5 MB）")}<input type="file" name="avatar" accept="image/png,image/jpeg,image/webp" /></label>
        {current.avatarId && <label className="checkbox-row"><input type="checkbox" name="removeAvatar" />{t("移除头像")}</label>}
        <button>{t("保存公开资料")}</button>
      </ActionForm>
    </section>
    {academic && current.name && <section className="panel stack">
      <h2>{t("资料核验")}</h2>
      {Object.entries(scopeLabels).map(([scope, label]) => {
        const record = verifications.find((item) => item.scope === scope);
        return <details key={scope}>
          <summary>{t(label)}{record && ` · ${t(reviewLabels[record.status])}`}</summary>
          {(!record || record.status === "REJECTED" || record.status === "REVOKED") && <ActionForm actor={actor} command="profiles/verify" back="/settings/identities">
            <IdentityTag identity={current} />
            <input type="hidden" name="scope" value={scope} />
            <label>{t("核验依据（仅审核人员可见）")}<textarea name="evidence" minLength={10} maxLength={1800} required /></label>
            <button>{t("提交核验申请")}</button>
          </ActionForm>}
        </details>;
      })}
    </section>}
  </div>;
}
