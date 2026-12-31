"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BriefcaseBusiness, LoaderCircle } from "lucide-react";
import ResumeAnalysisResults from "@/components/resume-analysis-results";
import { useAuth } from "@/lib/auth-context";
import { listResumes, type StoredResume } from "@/lib/resume-service";

export function JobMatchesStat() {
  const { user } = useAuth();
  const [matchCount, setMatchCount] = useState<number | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user) return;
    listResumes(user.id, 1, 100)
      .then((history) => {
        const latestAnalyzed = history.items.find(
          (item) => item.source === "backend" && item.analysis,
        );
        if (active) {
          setMatchCount(latestAnalyzed?.analysis?.recommendations.length ?? 0);
        }
      })
      .catch(() => {
        if (active) setUnavailable(true);
      });
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <article className="rounded-2xl border border-[#e9efeb] bg-white p-3.5 shadow-[0_2px_8px_rgba(30,75,60,0.025)] sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium text-[#768780] sm:text-[11px]">Job matches</span>
        <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#fff3d4] text-[#bd8b28]">
          <BriefcaseBusiness size={15} />
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-[24px] leading-none font-semibold tracking-[-0.05em] text-[#183f40]">
          {unavailable ? "—" : matchCount ?? "—"}
        </span>
        <span className="text-[10px] text-[#82918c]">roles</span>
      </div>
      <div className="mt-2 text-[9px] font-medium text-[#438c70]">
        {unavailable
          ? "Unable to load resume recommendations"
          : matchCount === null
            ? "Loading analysis…"
            : matchCount
              ? "From your four-factor analysis"
              : "Analyze a resume to get matches"}
      </div>
    </article>
  );
}

export default function JobMatchesDashboard() {
  const { user } = useAuth();
  const [resume, setResume] = useState<StoredResume | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!user) return;
    listResumes(user.id, 1, 100)
      .then((history) => {
        if (!active) return;
        const latestAnalyzed = history.items.find(
          (item) => item.source === "backend" && item.analysis,
        );
        setResume(latestAnalyzed ?? null);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load analyzed resumes.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <section id="jobs" className="space-y-4">
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#e9efeb] bg-white py-10 text-sm text-[#768780]">
          <LoaderCircle size={17} className="animate-spin" /> Loading your job recommendations…
        </div>
      ) : resume?.analysis ? (
        <ResumeAnalysisResults
          analysis={resume.analysis}
          title={resume.name}
        />
      ) : (
        <div className="rounded-2xl border border-[#e9efeb] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#e7efff] text-[#6079b6]">
              <BriefcaseBusiness size={15} />
            </span>
            <h2 className="text-[13px] font-semibold text-[#194647]">Job matches for you</h2>
          </div>
          <p className="mt-2 text-xs leading-5 text-[#82918c]">
            {error || "Upload and analyze a PDF resume to see recommendations based only on your department, skills, academic marks, and academic year."}
          </p>
          <Link
            href="/resume"
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-xl bg-[#0d7771] px-3.5 text-xs font-semibold text-white hover:bg-[#096862]"
          >
            Go to My Resume <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </section>
  );
}
