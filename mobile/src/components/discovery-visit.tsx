"use client";

import { useEffect } from "react";

type Kind = "POST" | "PAPER";

export function DiscoveryVisit({ id, kind, identity, revision }: {
  id: string; kind: Kind; identity: string; revision: number;
}) {
  useEffect(() => {
    const recorded = new Set<string>();
    const send = (event: string) => {
      if (recorded.has(event)) return;
      recorded.add(event);
      void fetch("/api/v1/discovery/visit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, kind: event, expectedIdentity: identity, expectedRevision: revision }),
        keepalive: true,
      }).catch(() => {});
    };
    const dwell = (element: Element | null, event: string, milliseconds: number) => {
      if (!element) return () => {};
      let timer: ReturnType<typeof setTimeout> | undefined;
      let inView = false;
      const update = () => {
        clearTimeout(timer);
        if (inView && document.visibilityState === "visible") {
          timer = setTimeout(() => send(event), milliseconds);
        }
      };
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRect.height >= Math.min(40, entry.boundingClientRect.height);
        update();
      }, { threshold: [0, 0.02, 0.1, 0.4] });
      observer.observe(element);
      document.addEventListener("visibilitychange", update);
      return () => {
        clearTimeout(timer);
        observer.disconnect();
        document.removeEventListener("visibilitychange", update);
      };
    };
    const opened = () => {
      if (document.visibilityState === "visible") send(kind + "_OPEN");
    };
    opened();
    document.addEventListener("visibilitychange", opened);
    const stopReading = dwell(document.querySelector(kind === "PAPER" ? ".paper-masthead" : ".post-detail .body-copy"), kind + "_READ", 7_000);
    const stopDiscussion = kind === "PAPER" ? dwell(document.querySelector("#discussion"), "PAPER_DISCUSSION", 6_000) : undefined;
    return () => {
      stopReading();
      stopDiscussion?.();
      document.removeEventListener("visibilitychange", opened);
    };
  }, [id, kind, identity, revision]);
  return null;
}
