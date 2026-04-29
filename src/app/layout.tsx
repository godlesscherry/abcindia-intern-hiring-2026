import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Intern Hiring Platform",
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
