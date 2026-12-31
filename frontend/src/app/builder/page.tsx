import type { Metadata } from "next";
import ResumeBuilderPage from "@/components/resume-builder-page";

export const metadata: Metadata = {
  title: "Resume Builder — Nextstep",
  description: "Create, preview, and download an ATS-friendly resume.",
};

export default function ResumeBuilderRoute() {
  return <ResumeBuilderPage />;
}
