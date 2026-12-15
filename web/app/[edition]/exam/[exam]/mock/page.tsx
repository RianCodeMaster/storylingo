import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MockList } from "@/components/MockExam";
import { EXAMS } from "@/lib/exam";

// The complete practice exams of an exam, e.g. /almanya/exam/dtz/mock. For search engines there is /almanya/dtz/modelltest-b1.
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function Mocks({ params }: PageProps<"/[edition]/exam/[exam]/mock">) {
  return (
    <Suspense fallback={<main />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/[edition]/exam/[exam]/mock">["params"] }) {
  const { exam } = await params;
  if (!EXAMS[exam]?.mock) notFound();
  return <MockList examId={exam} />;
}
