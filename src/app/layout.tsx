import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shohayok",
  description: "Shohayok, a verified home-care marketplace in Dhaka.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}
