import type { Metadata } from "next";
import { photoStatus } from "@/lib/server/photos";
import { PhonePhoto } from "./PhonePhoto";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "صورتك | GradXThon", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const status = await photoStatus(id).catch(() => ({ state: "gone" as const }));
  return <PhonePhoto id={id} initial={status.state === "ok" ? { expiresAt: status.expiresAt } : null} />;
}
