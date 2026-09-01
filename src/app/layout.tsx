import type { Metadata } from "next";
import { Share_Tech_Mono } from "next/font/google";
import "./globals.css";
const techMono = Share_Tech_Mono({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});
export const metadata: Metadata = {
  title: "JARVIS // AI Command Center",
  description: "Next-gen AI Agent Command Center",
};
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={techMono.className}>
      <body
        className={`${techMono.className} bg-[#020617] text-[#f8fafc] overflow-hidden`}
      >
        {children}
      </body>
    </html>
  );
}
