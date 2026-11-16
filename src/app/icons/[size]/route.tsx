import { brandIcon } from "@/lib/brand-icon";

export const runtime = "edge";

export async function GET(req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const px = size === "512" ? 512 : 192;
  const maskable = new URL(req.url).searchParams.has("maskable");
  const res = brandIcon(px, maskable);
  res.headers.set("Cache-Control", "public, max-age=604800, immutable");
  return res;
}
