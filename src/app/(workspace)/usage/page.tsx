import type { Metadata } from "next";
import { UsageScreen } from "@/components/features/usage/UsageScreen";

export const metadata: Metadata = {
  title: "Usage",
};

export default function UsagePage() {
  return <UsageScreen />;
}
