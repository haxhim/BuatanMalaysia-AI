import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BuatanMalaysia AI · Workspace",
  description:
    "Build Locally. Innovate Globally. A browser-based AI project studio by HAX Venture.",
  icons: {
    icon: { url: "/brand/icon.png", type: "image/png", sizes: "64x64" },
    shortcut: "/brand/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
