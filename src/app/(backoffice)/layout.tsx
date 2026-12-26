import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans } from "next/font/google";

import "./backoffice.css";

const backofficeFont = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--bo-font",
});

export const metadata: Metadata = {
  title: {
    default: "Backoffice | CP Peixoto",
    template: "%s | Backoffice CP Peixoto",
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#1a1d1b",
  viewportFit: "cover",
};

export default function BackofficeRootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html className={backofficeFont.variable} lang="pt-PT">
      <body className="backoffice-body">{children}</body>
    </html>
  );
}
