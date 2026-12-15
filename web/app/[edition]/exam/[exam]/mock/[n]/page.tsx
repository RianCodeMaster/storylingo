import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MockExam } from "@/components/MockExam";
import { EXAMS } from "@/lib/exam";

// One complete practice exam, e.g. /almanya/exam/dtz/mock/1 (components/MockExam.tsx).
export const metadata: Metadata = { robots: { index: false, follow: true } };

export function generateStaticParams({ params }: { params: { exam: string } }) {
  const exams = EXAMS[params.exam]?.mock?.exams.map((_, i) => ({ n: String(i + 1) })) ?? [];
  // Cache Components wants at least one address; an exam without practice exams gets a placeholder that is a 404.
  return exams.length ? exams : [{ n: "-" }];
}

export default function Mock({ params }: PageProps<"/[edition]/exam/[exam]/mock/[n]">) {
  return (
    <Suspense fallback={<main />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/[edition]/exam/[exam]/mock/[n]">["params"] }) {
  const { exam, n } = await params;
  if (!/^[1-9]\d*$/.test(n) || !EXAMS[exam]?.mock?.exams[Number(n) - 1]) notFound();
  return <MockExam key={n} examId={exam} n={Number(n)} />;
}
