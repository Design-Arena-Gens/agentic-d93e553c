import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Python Code Editor",
  description: "Run Python code in your browser",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
