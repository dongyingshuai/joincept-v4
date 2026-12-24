"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { FormEvent, ReactNode } from "react";

export function InteractiveForm({ action, className, multipart, messages, children, refreshOnSuccess }: {
  action: string;
  className: string;
  multipart: boolean;
  messages: Record<string, string>;
  children: ReactNode;
  refreshOnSuccess: boolean;
}) {
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState("");
  const [success, setSuccess] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running.current || refreshing) return;
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const fields = new FormData(form, submitter);
    const body = multipart ? fields : new URLSearchParams(
      Array.from(fields, ([key, value]) => [key, typeof value === "string" ? value : value.name]),
    );

    running.current = true;
    setPending(true);
    setProblem("");
    setSuccess(false);
    let navigating = false;
    try {
      const response = await fetch(action, {
        body, method: "POST", headers: { Accept: "application/json" }, redirect: "error",
      });
      const result: { error?: string; location?: string } = await response.json();
      if (!response.ok) {
        setProblem(result.error && Object.hasOwn(messages, result.error) ? messages[result.error] : messages.unavailable);
        return;
      }
      const target = result.location ? new URL(result.location, window.location.origin) : null;
      if (!target || target.origin !== window.location.origin) throw new Error("Invalid form destination");
      const current = new URL(window.location.href);
      if (refreshOnSuccess && target.pathname === current.pathname) {
        startTransition(() => router.refresh());
        setSuccess(true);
        return;
      }
      if (target.pathname === current.pathname && target.search === current.search) {
        window.history.replaceState(window.history.state, "", target);
        window.location.reload();
      } else {
        window.location.assign(target);
      }
      navigating = true;
    } catch {
      setProblem(messages.unavailable);
    } finally {
      if (!navigating) {
        running.current = false;
        setPending(false);
      }
    }
  }

  return <form className={className} action={action} method="post" encType={multipart ? "multipart/form-data" : undefined}
    onSubmit={submit} aria-busy={pending || refreshing}>
    <fieldset className="form-fields" disabled={!refreshOnSuccess && (pending || refreshing)}>
      {children}
    </fieldset>
    {(pending || refreshing) && <p className="muted form-feedback" role="status">{messages.pending}</p>}
    {success && !refreshing && <p className="sr-only" role="status">{messages.saved}</p>}
    {problem && <p className="error notice form-feedback" role="alert">{problem}</p>}
  </form>;
}
