"use client";

import { Download, FileText } from "lucide-react";
import { PDFDownloadLink, PDFViewer } from "@react-pdf/renderer";
import ResumePDFDocument from "@/components/resume-pdf-document";
import type {
  BuilderResumeData,
  BuilderTemplate,
  GeneratedResumeContent,
} from "@/lib/resume-builder-service";

function downloadFilename(title: string) {
  const safeTitle = title.trim().replace(/[<>:"/\\|?*]+/g, "_");
  return `${safeTitle || "Resume"}.pdf`;
}

export default function ResumePDFPreviewClient({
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
  const resumeText = [
    ...Object.values(data.personalDetails),
    data.careerObjective,
    ...data.education.flatMap((entry) => [
      entry.institution,
      entry.degree,
      entry.specialization,
      entry.graduationYear,
      entry.grade,
      entry.details,
    ]),
    ...data.skills,
    ...data.projects.flatMap((entry) => [
      entry.title,
      entry.description,
      ...entry.technologies,
      entry.link,
    ]),
    ...data.internships.flatMap((entry) => [
      entry.companyName,
      entry.jobTitle,
      entry.description,
    ]),
    ...data.certifications.flatMap((entry) => [
      entry.name,
      entry.organization,
      entry.issueDate,
    ]),
    ...data.achievements,
    ...data.languages,
    ...data.workExperience.flatMap((entry) => [
      entry.companyName,
      entry.jobTitle,
      entry.description,
    ]),
  ];
  const hasContent = resumeText.some((value) => value.trim().length > 0);
  const document = (
    <ResumePDFDocument
      data={data}
      generatedContent={generatedContent}
      template={template}
    />
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-[#dcebe3] bg-white shadow-[0_8px_30px_-24px_rgba(16,71,68,0.28)]">
      <header className="flex items-center justify-between gap-3 border-b border-[#e9efeb] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[#214647]">Live resume preview</h2>
          <p className="mt-0.5 text-[10px] text-[#82918c]">
            ATS-friendly, selectable PDF text
          </p>
        </div>
        {hasContent ? (
          <PDFDownloadLink
            document={document}
            fileName={downloadFilename(title)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#0d7771] px-3 text-[11px] font-semibold text-white hover:bg-[#096862]"
          >
            {({ loading, error }) => (
              <>
                <Download size={14} />
                {error ? "PDF error" : loading ? "Preparing…" : "Download PDF"}
              </>
            )}
          </PDFDownloadLink>
        ) : (
          <span className="text-[10px] text-[#82918c]">Add details to download</span>
        )}
      </header>
      {hasContent ? (
        <PDFViewer
          width="100%"
          height="760px"
          showToolbar
          className="block border-0"
        >
          {document}
        </PDFViewer>
      ) : (
        <div className="flex h-[760px] flex-col items-center justify-center px-6 text-center">
          <span className="flex size-11 items-center justify-center rounded-xl bg-[#edf7f1] text-[#347862]">
            <FileText size={19} />
          </span>
          <p className="mt-3 text-xs font-semibold text-[#45645a]">
            Your resume preview will appear here
          </p>
          <p className="mt-1 max-w-xs text-[10px] leading-4 text-[#82918c]">
            Add your name and resume details to start building.
          </p>
        </div>
      )}
    </section>
  );
}
