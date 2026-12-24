"use client";

import Link from "next/link";
import { Bookmark, CircleUserRound, Settings2, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function AccountMenu({ labels }: {
  labels: { account: string; settings: string; identities: string; saved: string };
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const toggle = useRef<HTMLElement>(null);
  const pathname = usePathname();
  useEffect(() => { if (menu.current) menu.current.open = false; }, [pathname]);

  return <details ref={menu} className="account-menu" onKeyDown={(event) => {
    if (event.key !== "Escape" || !menu.current?.open) return;
    menu.current.open = false;
    toggle.current?.focus();
  }} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
  }}>
    <summary ref={toggle} className="button secondary header-account"><UserRound size={16} aria-hidden="true" />{labels.account}</summary>
    <nav className="account-dropdown" aria-label={labels.account} onClick={() => { if (menu.current) menu.current.open = false; }}>
      <Link href="/settings"><Settings2 size={16} aria-hidden="true" />{labels.settings}</Link>
      <Link href="/settings/identities"><CircleUserRound size={16} aria-hidden="true" />{labels.identities}</Link>
      <Link href="/saved"><Bookmark size={16} aria-hidden="true" />{labels.saved}</Link>
    </nav>
  </details>;
}
