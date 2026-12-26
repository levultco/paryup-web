"use client";

import { useState } from "react";
import { defaultAvatarUrl } from "@/lib/default-avatar";

export function UserAvatar({
  id,
  image,
  alt = "",
}: {
  id: string;
  image?: string | null;
  alt?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = image && image !== failedSrc ? image : defaultAvatarUrl(id);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      onError={() => {
        if (image && src === image) setFailedSrc(image);
      }}
      className="h-full w-full object-cover"
    />
  );
}
