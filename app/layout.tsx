import type { Metadata } from "next";
import "./theme.css";
import "./globals.css";
import "./site.css";

export const metadata: Metadata = {
  title: "SafeHire",
  icons: { icon: { url: "/safehire.svg", type: "image/svg+xml", sizes: "any" } },
  description: "Self-hosted technical interviews with a shared editor, video call, and sandboxed code execution.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "try { const t = localStorage.getItem('room-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch {}" }} /></head>
      <body>{children}</body>
    </html>
  );
}
