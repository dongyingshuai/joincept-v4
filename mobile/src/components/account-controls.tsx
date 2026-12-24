"use client";

import { useState } from "react";

export function AccountControls({ copy }: { copy: {
  currentPassword: string; newPassword: string; change: string; logout: string;
  pending: string; success: string; error: string;
} }) {
  const [status, setStatus] = useState<"pending" | "success" | "error" | null>(null);

  async function send(path: string, body: Record<string, unknown>) {
    setStatus("pending");
    try {
      const response = await fetch(`/api/auth/${path}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error("auth");
      if (path === "sign-out") return window.location.assign("/");
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="stack">
      <form className="stack" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        event.currentTarget.reset();
        void send("change-password", {
          currentPassword: data.get("currentPassword"), newPassword: data.get("newPassword"),
          revokeOtherSessions: true,
        });
      }}>
        <label>{copy.currentPassword}<input name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required /></label>
        <label>{copy.newPassword}<input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
        <button disabled={status === "pending"}>{copy.change}</button>
      </form>
      <button className="secondary" type="button" disabled={status === "pending"} onClick={() => void send("sign-out", {})}>{copy.logout}</button>
      {status && <p role={status === "error" ? "alert" : "status"}>{copy[status]}</p>}
    </div>
  );
}
