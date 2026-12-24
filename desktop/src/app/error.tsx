"use client";

import { RecoveryPanel, useRecoveryLanguage } from "@/components/recovery-panel";

export default function PageError() {
  return <RecoveryPanel language={useRecoveryLanguage()} />;
}
