"use client";

/** Opens the browser's print dialog. The print styles keep just the title, times, ingredients and steps. */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="font-semibold underline print:hidden">
      Print
    </button>
  );
}
