"use client";

import { useState } from "react";

type Mode = "login" | "register" | "forgot-password" | "reset-password" | "resend-verification";

type Copy = {
  email: string;
  password: string;
  submit: string;
  pending: string;
  error: string;
  rateLimited: string;
  done: string;
  verification: string;
};

export function AuthForm({ mode, token, copy }: { mode: Mode; token?: string; copy: Copy }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const email = data.get("email");
    const password = data.get("password");
    const commands = {
      login: { path: "sign-in/email", body: { email, password } },
      register: { path: "sign-up/email", body: { email, password, name: "平台账号", callbackURL: "/login" } },
      "forgot-password": { path: "request-password-reset", body: { email, redirectTo: "/reset-password" } },
      "resend-verification": { path: "send-verification-email", body: { email, callbackURL: "/login" } },
      "reset-password": { path: "reset-password", body: { token, newPassword: password } },
    };
    const { path, body } = commands[mode];
    setFailed(false);
    setMessage("");
    setPending(true);
    try {
      const res = await fetch(`/api/auth/${path}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!res.ok) {
        setFailed(true);
        setMessage(res.status === 429 ? copy.rateLimited : copy.error);
        return;
      }
      if (mode === "login") return window.location.assign("/");
      if (mode === "register") {
        const result = await res.json();
        if (result.signedIn) return window.location.assign("/");
        setMessage(copy.verification);
      } else {
        setMessage(copy.done);
      }
    } catch {
      setFailed(true);
      setMessage(copy.error);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      {mode !== "reset-password" && (
        <label>{copy.email}<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      )}
      {mode !== "forgot-password" && mode !== "resend-verification" && (
        <label>{copy.password}<input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? undefined : 12} maxLength={128} required /></label>
      )}
      <button type="submit" disabled={pending}>{pending ? copy.pending : copy.submit}</button>
      {message && <p role={failed ? "alert" : "status"} className={failed ? "error" : "muted"}>{message}</p>}
    </form>
  );
}
