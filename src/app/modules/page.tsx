import type { Metadata } from "next";
import ModuleSelect from "@/components/landing/ModuleSelect";

export const metadata: Metadata = {
  title: "Choose Module",
};

export default function ModulesPage() {
  return <ModuleSelect />;
}
