import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pulse - Family Energy Tracker",
  description:
    "Track daily mood and energy for each family member. Spot patterns, predict rough days, plan around everyone's rhythm.",
  openGraph: {
    title: "Pulse - Family Energy Tracker",
    description:
      "Daily check-ins, 30-day heatmap, weekly insights. Know your family's rhythm.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
