import type { Metadata } from "next";
import AcademicApp from "@/components/app/AcademicApp";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function AcademicRealPage() {
  return <AcademicApp mode="real" />;
}
