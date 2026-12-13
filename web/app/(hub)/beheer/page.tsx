import type { Metadata } from "next";
import { Brand } from "@/components/Brand";
import OwnerPage from "@/components/OwnerPage";
import { PageLanguage } from "@/components/PartnerCalc";
import nl from "@/dictionaries/nl.json";

/** The owner's overview (docs/beheer.md), in Dutch: only the owner uses it. What it shows comes from /api/beheer. */

export const instant = false;

export const metadata: Metadata = { title: "Beheer – Qissio", robots: { index: false, follow: false } };

export default function BeheerPage() {
  return (
    <main className="landing partners" lang="nl" dir="ltr">
      <PageLanguage lang="nl" dir="ltr" script="latin" />
      <Brand />
      <OwnerPage login={nl.account} />
    </main>
  );
}
