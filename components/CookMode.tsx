"use client";

import { useEffect, useState } from "react";

/**
 * A full-screen, large-text view for cooking: tap an ingredient or step to check it off,
 * and the screen stays awake while it is open (where the browser supports Wake Lock).
 */
export function CookMode({ title, ingredients, steps }: { title: string; ingredients: string[]; steps: string[] }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) {
      return;
    }
    let lock: WakeLockSentinel | null = null;
    async function requestLock(): Promise<void> {
      try {
        lock = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {
        // why: low battery or an unsupported browser: cook mode still works, the screen may just dim.
      }
    }
    // why: the browser drops the lock when the tab is hidden, so take it again on return.
    function onVisible(): void {
      if (document.visibilityState === "visible") {
        void requestLock();
      }
    }
    void requestLock();
    document.addEventListener("visibilitychange", onVisible);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      document.body.style.overflow = "";
      void lock?.release();
    };
  }, [open]);

  function toggle(key: string): void {
    setDone((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  // why: a plain function, not a component, so React keeps each checkbox between renders.
  function item(id: string, text: string, number?: number) {
    const checked = done.has(id);
    return (
      <li key={id}>
        <label className="flex cursor-pointer items-start gap-4 rounded-xl p-3 hover:bg-silver/25">
          <input type="checkbox" checked={checked} onChange={() => toggle(id)} className="mt-2 h-7 w-7 flex-none" />
          <span className={checked ? "text-navy/50 line-through" : ""}>
            {number !== undefined && <span className="font-semibold">{number}. </span>}
            {text}
          </span>
        </label>
      </li>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="button print:hidden">
        Cook mode
      </button>
    );
  }
  return (
    <div role="dialog" aria-modal="true" aria-label={`Cook mode: ${title}`} className="fixed inset-0 z-50 overflow-y-auto bg-white text-2xl text-navy">
      <div className="mx-auto max-w-3xl px-5 py-6">
        <div className="sticky top-0 flex items-center justify-between gap-4 bg-white py-3">
          <h2 className="font-display text-3xl font-bold">{title}</h2>
          <button type="button" onClick={() => setOpen(false)} className="button flex-none" autoFocus>
            Close
          </button>
        </div>
        <h3 className="heading mt-6">Ingredients</h3>
        <ul className="mt-3 space-y-1">
          {ingredients.map((line, index) => item(`i${index}`, line))}
        </ul>
        <h3 className="heading mt-10">Directions</h3>
        <ol className="mt-3 space-y-3 leading-relaxed">
          {steps.map((line, index) => item(`s${index}`, line, index + 1))}
        </ol>
      </div>
    </div>
  );
}
