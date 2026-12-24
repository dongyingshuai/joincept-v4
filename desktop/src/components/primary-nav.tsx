"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Bookmark, FileText, House, PenLine, Search, UserPlus, UsersRound } from "lucide-react";

const destinations = {
  home: { href: "/", icon: House },
  papers: { href: "/papers", icon: FileText },
  search: { href: "/search", icon: Search },
  groups: { href: "/groups", icon: UsersRound },
  inbox: { href: "/inbox", icon: Bell },
  saved: { href: "/saved", icon: Bookmark },
} as const;

export function PrimaryNav({ label, labels, signedIn, composeHref, pendingLabel }: {
  label: string; labels: Record<keyof typeof destinations | "compose" | "register", string>; signedIn: boolean; composeHref: string; pendingLabel: string;
}) {
  const pathname = usePathname();
  return <nav className="side-nav" aria-label={label}>
    {Object.entries(destinations).map(([rawKey, { href, icon: Icon }]) => {
      const key = rawKey as keyof typeof destinations;
      if (!signedIn && (key === "inbox" || key === "saved")) return null;
      const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/"))
        || (key === "home" && pathname.startsWith("/posts/") && pathname !== "/posts/new")
        || (key === "inbox" && (pathname.startsWith("/messages") || pathname === "/cases"));
      return <Link key={key} href={href} prefetch={false} className={key === "search" ? "mobile-search" : key === "saved" ? "desktop-nav-only" : undefined} aria-current={active ? "page" : undefined}>
        <Icon size={19} aria-hidden="true" /><span>{labels[key]}</span><NavPending label={pendingLabel} />
      </Link>;
    })}
    <Link href={signedIn ? composeHref : "/register"} className="nav-compose" prefetch={false} aria-current={pathname === (signedIn ? "/posts/new" : "/register") ? "page" : undefined}>
      {signedIn ? <PenLine size={19} aria-hidden="true" /> : <UserPlus size={19} aria-hidden="true" />}
      <span>{signedIn ? labels.compose : labels.register}</span><NavPending label={pendingLabel} />
    </Link>
  </nav>;
}

function NavPending({ label }: { label: string }) {
  const { pending } = useLinkStatus();
  return pending ? <span className="nav-pending" role="status"><span className="sr-only">{label}</span></span> : null;
}
