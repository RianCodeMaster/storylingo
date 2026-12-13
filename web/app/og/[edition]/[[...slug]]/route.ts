import sharp from "sharp";
import { publicStories } from "@/lib/catalog";

/**
 * The picture of a shared link: a story's drawing as a small JPEG of 1200 x 630, the shape every platform expects
 * (/og/duits/bananen-hund); without a story the edition's first one (/og/duits). The drawings themselves are 1.5 MB
 * PNGs, which WhatsApp leaves out. Only covers of public stories, so this cannot be used to fetch anything else.
 */
export async function GET(request: Request, { params }: RouteContext<"/og/[edition]/[[...slug]]">) {
  const { edition, slug } = await params;
  const stories = await publicStories(edition);
  const cover = (slug ? stories.find((s) => s.slug === slug[0]) : stories.find((s) => s.free && s.cover))?.cover;
  if (!cover) return new Response("Not found", { status: 404 });
  const drawing = await fetch(new URL(cover, request.url));
  if (!drawing.ok) return new Response("Not available", { status: 502 });
  const jpeg = await sharp(Buffer.from(await drawing.arrayBuffer())).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 80 }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, s-maxage=2592000" },
  });
}
