import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ISR Marketing Studio",
  description: "A considered workspace for content, campaigns, and publishing.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
