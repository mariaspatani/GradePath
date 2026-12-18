import type { Metadata, Viewport } from "next";
import { Sora, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

// Display face for headings / numerals — geometric and distinctive.
const sora = Sora({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

// Body face — highly legible at small sizes.
const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: "GradePath",
  title: {
    default: "GradePath – Your Academic Journey",
    template: "GradePath | %s",
  },
  description:
    "Track SGPA and CGPA, predict semester outcomes, plan target grades, and analyse your resume with AI. Built for engineering students.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon.png", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#4F46E5",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sora.variable} ${plusJakarta.variable}`}>
      <body style={{ fontFamily: "var(--font-plus-jakarta), system-ui, sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
