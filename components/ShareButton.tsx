"use client";

import { useState } from "react";

/** Opens the phone's share sheet where there is one, and copies the page link everywhere else. */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function share(): Promise<void> {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // why: closing the share sheet is not a failure, so do nothing more.
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <button type="button" onClick={share} className="font-semibold underline" aria-live="polite">
      {copied ? "Link copied" : "Share"}
    </button>
  );
}
