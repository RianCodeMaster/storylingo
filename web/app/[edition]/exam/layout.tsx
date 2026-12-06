import { RecordArrival } from "@/components/RecordArrival";
import { getEdition } from "../dictionaries";

/** Every exam screen counts the visit (components/RecordArrival.tsx): ads and partner links land here directly. */
export default async function ExamLayout({ children }: LayoutProps<"/[edition]/exam">) {
  const { edition } = await getEdition();
  return (
    <>
      <RecordArrival edition={edition.slug} base={edition.base} />
      {children}
    </>
  );
}
