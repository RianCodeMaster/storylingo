"use client";

/** Prints the page, or saves it as a PDF (every browser offers both); @media print in globals.css keeps only the text. */
export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className="print-button" onClick={() => window.print()}>
      <span aria-hidden>🖨️</span> {label}
    </button>
  );
}
