"use client";

import { RecoveryPanel, useRecoveryLanguage } from "@/components/recovery-panel";
import "./globals.css";

export default function GlobalError() {
  const language = useRecoveryLanguage();
  return <html lang={language}>
    <body>
      <main className="global-recovery"><RecoveryPanel language={language} /></main>
    </body>
  </html>;
}
