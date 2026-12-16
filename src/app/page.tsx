"use client";

import { useState } from "react";
import LandingPage from "@/components/landing/LandingPage";
import AppShell from "@/components/app/AppShell";
import { AppModeProvider } from "@/lib/context/AppModeContext";
import type { AppView } from "@/lib/types";

export default function Home() {
  const [view, setView] = useState<AppView>("land");

  return (
    <AppModeProvider>
      {view === "app" ? (
        <AppShell onGoHome={() => setView("land")} />
      ) : (
        <LandingPage onOpenApp={() => setView("app")} />
      )}
    </AppModeProvider>
  );
}
