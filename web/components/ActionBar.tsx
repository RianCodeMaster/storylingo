"use client";

/**
 * The bar at the bottom of an exam screen (docs/ux.md): the screen's one main button, and at most one quiet second
 * one, always in the same place within reach of the thumb. It stays fixed while the content scrolls; a spacer keeps
 * the last content above it.
 */
export default function ActionBar({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="action-bar-space" aria-hidden />
      <div className="action-bar">
        <div className="action-bar-inner">{children}</div>
      </div>
    </>
  );
}
