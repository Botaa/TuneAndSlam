import type { Metadata } from "next";
import Metronome from "@/components/metronome";

export const metadata: Metadata = {
  title: "Metronome — TuneAndSlam",
  description: "A free 40–240 BPM metronome with tap tempo, selectable 1/4–8/4 time signatures and an accented first beat.",
};

export default function MetronomePage() { return <Metronome />; }
