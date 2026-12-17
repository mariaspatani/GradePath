import type { Metadata } from "next";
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
  title: "GradePath – Your Academic Journey, Visualised",
  description:
    "Track SGPA and CGPA, test what-if exam outcomes, and see exactly what each upcoming semester needs to reach your target. Built first for KTU engineering students.",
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
