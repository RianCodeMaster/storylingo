"use client";

/** Something extra behind one line (docs/ux.md): there for who wants it, out of the way for everyone else. */
export default function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="card fold">
      <summary>{title}</summary>
      {children}
    </details>
  );
}
