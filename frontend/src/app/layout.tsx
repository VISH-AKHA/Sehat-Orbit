import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";

export const metadata: Metadata = {
  title: "Sehat Orbit | Better Healthcare. Smarter Decisions. For Everyone.",
  description:
    "AI-powered healthcare access, transparent cost estimation, government scheme discovery, and rural-to-urban referral pathways.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-teal-100 selection:text-teal-900">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
