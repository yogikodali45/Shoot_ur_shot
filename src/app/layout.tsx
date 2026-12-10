import type { Metadata, Viewport } from "next";
import { Archivo_Black, DM_Sans, DM_Serif_Display, Pacifico, Press_Start_2P } from "next/font/google";
import "./globals.css";

const archivoBlack = Archivo_Black({ variable: "--font-archivo-black", weight: "400", subsets: ["latin"], display: "swap" });
const dmSans = DM_Sans({ variable: "--font-dm-sans", weight: ["400", "500", "700"], subsets: ["latin"], display: "swap" });
// invite theme faces
const pacifico = Pacifico({ variable: "--font-pacifico", weight: "400", subsets: ["latin"], display: "swap" });
const dmSerif = DM_Serif_Display({ variable: "--font-dm-serif", weight: "400", subsets: ["latin"], display: "swap" });
const pressStart = Press_Start_2P({ variable: "--font-press-start", weight: "400", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://sus-three-ebon.vercel.app"),
  title: "shoot ur shot 💘",
  description: "make a cute little interactive invite and ask them out.",
  appleWebApp: { title: "shoot ur shot", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#FF3D8B",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fonts = [archivoBlack, dmSans, pacifico, dmSerif, pressStart].map((f) => f.variable).join(" ");
  return (
    <html lang="en" className={`${fonts} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
