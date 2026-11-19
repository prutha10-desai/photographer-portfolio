import type { Metadata } from "next";
import { InfoPage } from "@/components/info/InfoPage";

export const metadata: Metadata = {
  title: "Info",
  description: "About Jainam Bhavsar, photographer and video editor, and how to get in touch.",
};

export default function Page() {
  return <InfoPage />;
}
