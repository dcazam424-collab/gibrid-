import { useEffect, useState } from 'react';
import { AVATAR_PRESETS, BRAND_ASSETS } from '../data/assets';
import { createMediaObjectUrl } from '../store/idb';
import type { AvatarPresetId } from '../types';

interface AvatarDisplayProps {
  preset: AvatarPresetId;
  customAvatarId?: string;
  alt: string;
  sizeClass?: string;
  className?: string;
}

export function AvatarDisplay({
  preset,
  customAvatarId,
  alt,
  sizeClass = 'w-10 h-10',
  className = '',
}: AvatarDisplayProps) {
  const [customUrl, setCustomUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let created: string | null = null;

    if (preset === 'custom' && customAvatarId) {
      createMediaObjectUrl(customAvatarId).then((url) => {
        if (!active) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        created = url;
        setCustomUrl(url);
      });
    } else {
      setCustomUrl(null);
    }

    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [preset, customAvatarId]);

  const fallbackSrc =
    AVATAR_PRESETS.find((a) => a.id === preset)?.src || BRAND_ASSETS.avatarBoy;
  const src = customUrl || fallbackSrc;

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={`${sizeClass} rounded-full object-cover border border-[#CBE0D6] dark:border-[#2C423B] bg-[#E5F0EB] dark:bg-[#192823] shrink-0 ${className}`}
    />
  );
}
