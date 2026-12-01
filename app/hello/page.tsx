import type { Metadata } from "next";
import HelloContent from "@/components/HelloContent";

// Poster QR landing. Not in the nav or sitemap and not indexed, so page views
// here count poster scans.
export const metadata: Metadata = {
  title: { absolute: "Welcome | KD Genetics Koh Tao" },
  description: "KD Genetics, Tanote Bay, Koh Tao. Directions, hours and a welcome gift.",
  robots: { index: false, follow: false },
};

export default function HelloPage() {
  return <HelloContent />;
}
