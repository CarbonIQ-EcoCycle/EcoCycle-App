import Co2EdgeTopSuiteBar from "../components/Co2EdgeTopSuiteBar";
import React, { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EcoCycle - Packaging Scanner, Walk-By Drops & Hub Weigh-In",
  description:
    "Offline-first AI waste scanner, recycling symbol guide, collector pickups, and hub weighbridge verification.",
};

export const viewport: Viewport = {
  themeColor: "#003654",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased bg-[#F7F6F2] text-[#111317]">
        <Suspense fallback={<div className="sticky top-0 z-50 h-12 bg-[#003654]" />}>
          <Co2EdgeTopSuiteBar />
        </Suspense>
        <Suspense fallback={<div className="min-h-screen bg-[#F7F6F2]" />}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
