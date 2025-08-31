"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
  getTypeIconUrl,
  getLocalIconFilename,
  getLocalIconUrl,
} from "@/lib/utils";

interface EveIconProps {
  typeId?: number;
  groupId?: number;
  iconId?: number | null;
  size?: number;
  className?: string;
  fallbackIcon?: React.ReactNode;
}

/**
 * EVE Online icon component that displays item/type icons from the EVE Image Server
 * Based on https://developers.eveonline.com/docs/services/image-server/
 */
const EveIcon = ({
  typeId,
  groupId,
  iconId,
  size = 32,
  className = "",
  fallbackIcon,
}: EveIconProps) => {
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [iconUrl, setIconUrl] = useState<string | null>(null);

  useEffect(() => {
    const loadIcon = async () => {
      setIsLoading(true);
      setImageError(false);

      let url: string | null = null;

      // Priority 1: For types/items, try EVE Image Server first
      if (typeId) {
        url = getTypeIconUrl(typeId, size);
      }
      // Priority 2: For groups with iconId, try local icons first
      else if (iconId && iconId > 0) {
        try {
          const filename = await getLocalIconFilename(iconId);
          if (filename) {
            url = getLocalIconUrl(filename);
          }
        } catch (error) {
          console.error("Error loading local icon:", error);
        }

        // Fallback: Try EVE Image Server with iconId as typeId
        if (!url) {
          url = getTypeIconUrl(iconId, size);
        }
      }

      setIconUrl(url);
      if (!url) {
        setIsLoading(false);
      }
    };

    loadIcon();
  }, [typeId, groupId, iconId, size]);

  if (!iconUrl || imageError) {
    // Use the default EVE icon (7_64_15.png) as fallback instead of emoji
    const fallbackUrl = "/images/7_64_15.png";

    return (
      <div
        className={`relative ${className}`}
        style={{ width: size, height: size }}
      >
        {fallbackIcon ? (
          <div
            className="flex items-center justify-center bg-muted/20"
            style={{ width: size, height: size }}
          >
            {fallbackIcon}
          </div>
        ) : (
          <Image
            src={fallbackUrl}
            alt="EVE default icon"
            width={size}
            height={size}
            className="opacity-60"
            onError={() => {
              // If even the fallback image fails, show emoji
              console.warn("Fallback icon not found:", fallbackUrl);
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative ${className}`}
      style={{ width: size, height: size }}
    >
      {isLoading && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-muted/20  animate-pulse"
          style={{ width: size, height: size }}
        />
      )}
      <Image
        src={iconUrl}
        alt={`EVE item ${typeId || iconId || "unknown"}`}
        width={size}
        height={size}
        className={` ${
          isLoading ? "opacity-0" : "opacity-100"
        } transition-opacity`}
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setImageError(true);
          setIsLoading(false);
        }}
        unoptimized // Since it's an external image server
      />
    </div>
  );
};

export default EveIcon;
