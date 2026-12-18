import type { Metadata } from "next";
import CareerApp from "@/components/app/CareerApp";

export const metadata: Metadata = {
  title: "Career Dashboard",
};

export default function CareerRealPage() {
  return <CareerApp mode="real" />;
}
