"use client";

import dynamic from "next/dynamic";
import type {
  BuilderResumeData,
  BuilderTemplate,
  GeneratedResumeContent,
} from "@/lib/resume-builder-service";

const BrowserPDFPreview = dynamic(
  () => import("@/components/resume-pdf-preview-client"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[760px] items-center justify-center rounded-xl border border-[#e7efea] bg-white text-xs text-[#71847b]">
        Preparing your PDF preview…
      </div>
    ),
  },
);

export default function ResumePDFPreview({
  data,
  generatedContent,
  template,
  title,
}: {
  data: BuilderResumeData;
  generatedContent: GeneratedResumeContent | null;
  template: BuilderTemplate;
  title: string;
}) {
  return (
    <BrowserPDFPreview
      data={data}
      generatedContent={generatedContent}
      template={template}
      title={title}
    />
  );
}
