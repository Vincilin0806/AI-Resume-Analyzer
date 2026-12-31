"use client";

import { useEffect, useRef, useState } from "react";
import { getResumeBlob, type StoredResume } from "@/lib/resume-service";

export default function DocxPreview({ resume }: { resume: StoredResume }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const container = containerRef.current;
    const renderDocument = async () => {
      if (!container) return;
      container.replaceChildren();
      setError("");
      try {
        const blob =
          resume.blob ||
          (resume.source === "backend" ? await getResumeBlob(resume.id) : null);
        if (!blob) throw new Error("The stored document is unavailable.");
        const { renderAsync } = await import("docx-preview");
        await renderAsync(blob, container, undefined, {
          inWrapper: true,
          ignoreWidth: true,
          ignoreHeight: true,
          renderAltChunks: false,
        });
      } catch (cause) {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "This Word document could not be previewed.",
          );
        }
      }
    };
    void renderDocument();
    return () => {
      active = false;
      container?.replaceChildren();
    };
  }, [resume.id, resume.blob, resume.source]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#edf4f0] p-3 sm:p-6">
      {error ? (
        <p role="alert" className="mx-auto mt-8 max-w-xl rounded-xl bg-white p-5 text-sm text-[#9b423b]">
          {error}
        </p>
      ) : (
        <div
          ref={containerRef}
          className="docx-preview mx-auto max-w-[850px] text-sm text-[#31443a]"
          aria-label="Word document preview"
        />
      )}
    </div>
  );
}
