import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";

import "./backoffice.css";

const backofficeFont = Inter_Tight({
  subsets: ["latin"],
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
  themeColor: "#eeeeea",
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
