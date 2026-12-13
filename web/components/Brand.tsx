import Link from "next/link";

/**
 * Qissio's logo, on almost every page, and always the way to the front page. `?choose` because qissio.com itself sends
 * someone who is learning straight back to their language (proxy.ts): whoever taps the logo asks for the front page.
 * `small`: only the icon, in the bar above an app page, where the room is for the page's own title.
 */
export function Brand({ small = false }: { small?: boolean }) {
  return (
    <Link href="/?choose=1" className={small ? "brand brand-small" : "brand"} aria-label={small ? "Qissio" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
      <img src="/icon.svg" alt="" className="brand-icon" />
      {!small && <span className="edition-name">Qissio</span>}
    </Link>
  );
}
