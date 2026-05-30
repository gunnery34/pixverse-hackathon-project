import type { Metadata } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const aeonik = localFont({
  src: [
    { path: "../../public/fonts/AeonikPro-Light.woff2", weight: "300" },
    { path: "../../public/fonts/AeonikPro-Regular.woff2", weight: "400" },
    { path: "../../public/fonts/AeonikPro-Medium.woff2", weight: "500" },
    { path: "../../public/fonts/AeonikPro-Bold.woff2", weight: "700" },
    { path: "../../public/fonts/AeonikPro-Black.woff2", weight: "900" },
  ],
  variable: "--font-aeonik",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "RasaMap — Tempat Makan Enak Indonesia",
  description: "Cari rekomendasi resto/rumah makan enak di Indonesia dengan prompt, lengkap dengan lokasi dan peta.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${aeonik.variable} ${inter.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
