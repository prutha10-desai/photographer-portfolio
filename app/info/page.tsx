import type { Metadata } from "next";
import { Darkroom } from "@/components/Darkroom";

export const metadata: Metadata = {
  title: "Info",
  description: "About Jainam Bhavsar, photographer and video editor, and how to get in touch.",
};

export default function InfoPage() {
  return <Darkroom />;
}
