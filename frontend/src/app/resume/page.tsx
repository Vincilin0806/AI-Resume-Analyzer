import type { Metadata } from "next";
import ResumePage from "@/components/resume-page";

export const metadata: Metadata = {
  title: "My Resume — Nextstep",
  description: "Upload, preview, and organize your resumes.",
};

export default function MyResumeRoute() {
  return <ResumePage />;
}
