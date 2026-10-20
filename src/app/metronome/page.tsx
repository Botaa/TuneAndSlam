import type { Metadata } from "next";
import Metronome from "@/components/metronome";

export const metadata: Metadata = {
  title: "Metronome — TuneAndSlam",
  description: "A free 40–240 BPM metronome with tap tempo, four beats per bar and an accented first beat.",
};

export default function MetronomePage() { return <Metronome />; }
