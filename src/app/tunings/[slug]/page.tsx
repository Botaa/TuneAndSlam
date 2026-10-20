import { notFound } from "next/navigation";
import Tuner from "@/components/tuner";
import { PRESETS } from "@/lib/tunings";

export function generateStaticParams() { return PRESETS.map((tuning) => ({ slug: tuning.id })); }
export const dynamicParams = false;
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tuning = PRESETS.find((item) => item.id === slug);
  return { title: `${tuning?.name ?? "Guitar"} tuning — TuneAndSlam` };
}
export default async function TuningPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!PRESETS.some((tuning) => tuning.id === slug)) notFound();
  return <Tuner initialTuningId={slug} />;
}
