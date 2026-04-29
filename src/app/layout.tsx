import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ABC Fitness India Intern Hiring 2026",
  description:
    "End-to-end software developer intern hiring: apply, screen, evaluate, hire.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
