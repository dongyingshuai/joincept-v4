"use client";

import { CircleAlert } from "lucide-react";
import { useSyncExternalStore } from "react";

const copy = {
  "zh-Hans": { title: "暂时无法加载", description: "请重试，或返回首页。", reload: "重新加载", home: "返回首页" },
  "zh-Hant": { title: "暫時無法載入", description: "請重試，或返回首頁。", reload: "重新載入", home: "返回首頁" },
} as const;

type Language = keyof typeof copy;
const subscribe = () => () => {};

export function useRecoveryLanguage(): Language {
  // Language changes normally reload the page, including its error boundary.
  return useSyncExternalStore(
    subscribe,
    () => document.cookie.split(/;\s*/).includes("academic-language=zh-Hant") ? "zh-Hant" : "zh-Hans",
    () => "zh-Hans",
  );
}

export function RecoveryPanel({ language }: { language: Language }) {
  const labels = copy[language];
  return <section className="panel stack recovery-panel" role="alert" lang={language}>
    <span className="notice-symbol"><CircleAlert size={21} aria-hidden="true" /></span>
    <h1>{labels.title}</h1>
    <p className="muted">{labels.description}</p>
    <div className="row wrap">
      <button type="button" onClick={() => window.location.reload()}>{labels.reload}</button>
      <a className="button secondary" href="/">{labels.home}</a>
    </div>
  </section>;
}
