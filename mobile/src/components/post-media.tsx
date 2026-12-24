"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Expand, ImagePlus, X } from "lucide-react";

export function PostMediaViewer({ src, alt, openLabel, closeLabel }: {
  src: string; alt: string; openLabel: string; closeLabel: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <div className="post-media-viewer">
    <a className="media-trigger" href={src} onClick={(event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !dialog.current?.showModal) return;
      event.preventDefault();
      dialog.current.showModal();
    }}>
      <Image className="post-image" src={src} alt={alt} width={1000} height={620} unoptimized />
      <span><Expand size={16} aria-hidden="true" />{openLabel}</span>
    </a>
    <dialog ref={dialog} className="media-dialog" aria-label={openLabel}>
      <form method="dialog"><button type="submit" aria-label={closeLabel}><X size={22} aria-hidden="true" /></button></form>
      <Image src={src} alt={alt} width={1000} height={620} unoptimized />
    </dialog>
  </div>;
}

export function ImageField({ label, alt }: { label: string; alt: string }) {
  const [preview, setPreview] = useState<string>();
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  return <div className="image-field stack">
    <label><span className="row"><ImagePlus size={18} aria-hidden="true" />{label}</span>
      <input type="file" name="image" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
        const image = event.currentTarget.files?.[0];
        setPreview(image && image.size <= 5 * 1024 * 1024 && ["image/png", "image/jpeg", "image/webp"].includes(image.type)
          ? URL.createObjectURL(image) : undefined);
      }} />
    </label>
    {preview && <Image src={preview} alt={alt} width={320} height={200} unoptimized />}
  </div>;
}
