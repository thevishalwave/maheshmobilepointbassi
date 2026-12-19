import { files } from "@/db/schema";
import { db } from "@/db";
import { eq } from "drizzle-orm";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const [file] = await db
    .select()
    .from(files)
    .where(eq(files.id, (await params).id));
  if (!file) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(file.bytes, "base64")), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
