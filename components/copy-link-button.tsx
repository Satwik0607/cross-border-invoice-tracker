"use client";

import { useEffect, useRef, useState } from "react";

interface CopyLinkButtonProps {
  token: string;
}

export function CopyLinkButton({ token }: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    const shareUrl = `${window.location.origin}/i/${token}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition-all duration-150 hover:bg-neutral-100 hover:text-[#0A0A0A] active:scale-[0.98]"
    >
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}
