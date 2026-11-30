import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ExamItemPage from "@/components/ExamItemPage";
import { EXAMS, itemsOf } from "@/lib/exam";

// One item of a part, e.g. /almanya/exam/dtz/sprechen-2/doctor: one photo, one task, one letter or one set.
export const metadata: Metadata = { robots: { index: false, follow: true } };

export function generateStaticParams({ params }: { params: { exam: string; part: string } }) {
  const part = EXAMS[params.exam]?.parts.find((p) => p.key === params.part);
  const items = part ? itemsOf(part).map((item) => ({ item })) : [];
  // A part without items (introducing yourself) still needs one address for Cache Components: a 404 placeholder.
  return items.length ? items : [{ item: "-" }];
}

export default function Item({ params }: PageProps<"/[edition]/exam/[exam]/[part]/[item]">) {
  return (
    <Suspense fallback={<main />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/[edition]/exam/[exam]/[part]/[item]">["params"] }) {
  const { exam, part, item } = await params;
  const found = EXAMS[exam]?.parts.find((p) => p.key === part);
  if (!found || !itemsOf(found).includes(item)) notFound();
  return <ExamItemPage examId={exam} partKey={part} itemKey={item} />;
}
