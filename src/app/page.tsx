"use client";

import { useState } from "react";
import LandingPage from "@/components/landing/LandingPage";
import AppShell from "@/components/app/AppShell";
import type { AppView } from "@/lib/types";

export default function Home() {
  const [view, setView] = useState<AppView>("land");

  if (view === "app") {
    return <AppShell onGoHome={() => setView("land")} />;
  }

  return <LandingPage onOpenApp={() => setView("app")} />;
}
