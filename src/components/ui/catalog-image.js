"use client";

import Image from "next/image";
import { useState } from "react";

const fallback = "/images/home-hero.jpg";

function allowedSource(src) {
  if (!src || typeof src !== "string") return fallback;
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  try {
    const image = new URL(src);
    const storage = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
    if (image.protocol === "https:" && image.hostname === storage.hostname &&
        image.pathname.startsWith("/storage/v1/object/public/")) return src;
  } catch {
    // Missing catalog image or storage configuration.
  }
  return fallback;
}

export function CatalogImage({ src, alt = "", ...props }) {
  const [failed, setFailed] = useState(null);
  const source = src === failed ? fallback : allowedSource(src);
  return <Image {...props} src={source} alt={source === src || !alt ? alt : "Maran Farms fields"} onError={() => setFailed(src)} />;
}
