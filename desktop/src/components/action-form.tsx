import { cache } from "react";
import { InteractiveForm } from "@/components/interactive-form";
import type { Actor } from "@/server/actor";
import { locale } from "@/server/locale";

export function identityLabel(kind: "ACADEMIC" | "COMMUNITY") {
  return kind === "ACADEMIC" ? "学术身份" : "社区身份";
}

export async function IdentityTag({ identity }: { identity: Actor["current"] }) {
  const { t } = await locale();
  return <span className={`identity-tag ${identity.kind === "ACADEMIC" ? "academic" : "community"}`}>
    {t(identityLabel(identity.kind))}{identity.name ? ` · ${identity.name}` : ""}
  </span>;
}

export async function ActionForm({ actor, command, back, children, className = "stack", multipart = false, refreshOnSuccess = false }: {
  actor: Actor;
  command: string;
  back: string;
  children: React.ReactNode;
  className?: string;
  multipart?: boolean;
  refreshOnSuccess?: boolean;
}) {
  return <InteractiveForm className={className} action={`/api/v1/${command}`} multipart={multipart} refreshOnSuccess={refreshOnSuccess} messages={await formCopy()}>
    <input type="hidden" name="expectedIdentity" value={actor.current.id} />
    <input type="hidden" name="expectedRevision" value={actor.revision} />
    <input type="hidden" name="returnTo" value={back} />
    {children}
  </InteractiveForm>;
}

const messages: Record<string, string> = {
  login: "会话已到期，请在新标签页登录后确认当前身份。",
  pending: "正在提交…",
  saved: "已保存",
  reported: "举报已提交",
  identity_changed: "当前身份已切换。输入已保留，请确认身份后再提交。",
  invalid: "请检查输入后重新提交。",
  missing: "内容不可访问或已移除。",
  forbidden: "当前身份没有这项权限。",
  profile_needed: "请先设置当前身份的公开名称。",
  too_large: "文件或内容超过大小限制。",
  transfer_needed: "请先将群主身份转交给一名成员。",
  rate_limited: "操作过于频繁，请稍后重试。",
  follow_required: "对方只接收关注者发起的私信。",
  mutual_required: "对方只接收互关用户发起的私信。",
  awaiting_reply: "已发送一条私信，等对方回复后可以继续聊。",
  state_changed: "状态已变更或存在冲突。请刷新后确认。",
  source_unavailable: "论文元数据来源暂时不可用，请稍后重试。",
  paper_needed: "请先在论文库导入对应的 DOI。",
  unavailable: "暂时无法完成，请稍后重试。",
};

const formCopy = cache(async () => {
  const { t } = await locale();
  return Object.fromEntries(Object.entries(messages).map(([key, message]) => [key, t(message)]));
});

export async function Notice({ code }: { code?: string }) {
  if (typeof code !== "string" || !Object.hasOwn(messages, code)) return null;
  const { t } = await locale();
  return <p className={["saved", "reported"].includes(code) ? "success notice" : "error notice"} role={["saved", "reported"].includes(code) ? "status" : "alert"}>{t(messages[code])}</p>;
}
