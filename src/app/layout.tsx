import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Rénov'IA — Montrez à vos clients ce que leurs meubles pourraient devenir",
  description:
    "Rénov'IA aide les artisans à imaginer, visualiser, chiffrer et vendre des transformations à partir d'une simple photo.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#c2692b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
