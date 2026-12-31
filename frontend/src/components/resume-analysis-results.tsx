"use client";

import { BarChart3, BriefcaseBusiness, GraduationCap, Sparkles } from "lucide-react";
import type { ResumeAnalysis } from "@/lib/resume-service";

function marksLabel(analysis: ResumeAnalysis) {
  const marks = analysis.profile.academic_marks;
  if (marks.type === "Not Available" || marks.value === null) return "Not Available";
  if (marks.type === "percentage") return `${marks.value}%`;
  return `${marks.value} / ${marks.scale} CGPA`;
}

function MatchBar({ value }: { value: number | null }) {
  const color =
    value === null ? "#a3b2ab" : value >= 75 ? "#32a184" : value >= 50 ? "#e1b34f" : "#df8574";
  return (
    <div className="mt-3">
      <div className="mb-1.5 flex items-center justify-between text-[10px]">
        <span className="font-medium text-[#71847b]">Four-factor match</span>
        <span className="font-bold text-[#2e6354]">
          {value === null ? "Not enough data" : `${value}%`}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-[#edf2ef]"
        role="progressbar"
        aria-label={value === null ? "Match unavailable" : `${value}% match`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value ?? undefined}
      >
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${value ?? 0}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default function ResumeAnalysisResults({
  analysis,
  title,
}: {
  analysis: ResumeAnalysis;
  title?: string;
}) {
  const factors = [
    { label: "Department", value: analysis.profile.department, icon: GraduationCap },
    {
      label: "Identified skills",
      value: analysis.profile.skills.length
        ? analysis.profile.skills.join(", ")
        : "Not Available",
      icon: Sparkles,
    },
    { label: "Academic marks", value: marksLabel(analysis), icon: BarChart3 },
    { label: "Academic year", value: analysis.profile.academic_year, icon: GraduationCap },
  ];
  const missingSkills = Array.from(
    new Set(
      analysis.recommendations.flatMap((recommendation) =>
        recommendation.additional_skills_required.map((skill) => skill.trim()),
      ),
    ),
  ).filter(Boolean);

  return (
    <section
      id="resume-analysis"
      aria-labelledby="resume-analysis-title"
      className="space-y-4 rounded-2xl border border-[#dcebe3] bg-white p-4 shadow-[0_8px_30px_-24px_rgba(16,71,68,0.28)] sm:p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.12em] text-[#30927f] uppercase">
            Four-factor AI analysis
          </p>
          <h2 id="resume-analysis-title" className="mt-1 text-base font-semibold text-[#214647]">
            {title ? `Recommendations for ${title}` : "Your job recommendations"}
          </h2>
          <p className="mt-1 text-[10px] text-[#82918c]">
            AI-generated role suggestions, not live job listings. Match scores use only department, skills, academic marks, and academic year; missing factors are excluded.
          </p>
          <p className="mt-1 text-[10px] text-[#82918c]">
            Weights: department 30%, skills 40%, marks 15%, year 15%. Employer eligibility cutoffs are unavailable without a specific job posting.
          </p>
          <p className="mt-1 text-[10px] font-medium text-[#55746b]">
            {analysis.available_factors.length} of 4 factors found in the resume
          </p>
        </div>
        <span className="rounded-full bg-[#edf7f1] px-2.5 py-1 text-[10px] font-semibold text-[#347862]">
          {analysis.model}
        </span>
      </header>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {factors.map(({ label, value, icon: Icon }) => (
          <article key={label} className="min-w-0 rounded-xl border border-[#edf1ee] bg-[#fbfdfc] p-3">
            <div className="flex items-center gap-2 text-[#64877a]">
              <Icon size={14} />
              <h3 className="text-[10px] font-semibold">{label}</h3>
            </div>
            <p className="mt-2 break-words text-xs font-semibold leading-5 text-[#31584d]">
              {value}
            </p>
          </article>
        ))}
      </div>

      <div className="rounded-xl border border-[#edf1ee] bg-[#f7fbf9] p-3.5">
        <h3 className="text-[11px] font-semibold text-[#31584d]">AI analysis summary</h3>
        <p className="mt-1.5 text-xs leading-5 text-[#71847b]">{analysis.summary}</p>
      </div>

      <div className="flex items-center gap-2">
        <BriefcaseBusiness size={15} className="text-[#6079b6]" />
        <h3 className="text-sm font-semibold text-[#214647]">Recommended job roles</h3>
        <span className="rounded-full bg-[#edf2ff] px-2 py-0.5 text-[9px] font-semibold text-[#6176a9]">
          {analysis.recommendations.length}
        </span>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {analysis.recommendations.map((recommendation, index) => (
          <article
            key={`${recommendation.role}-${index}`}
            className="rounded-xl border border-[#e7efea] p-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-[#2c4b47]">{recommendation.role}</h4>
                <p className="mt-1 text-[10px] leading-4 text-[#82918c]">
                  {recommendation.why_recommended}
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-[#edf7f1] px-2 py-1 text-xs font-bold text-[#287764]">
                {recommendation.match_percentage === null
                  ? "N/A"
                  : `${recommendation.match_percentage}%`}
              </span>
            </div>
            <MatchBar value={recommendation.match_percentage} />
            <dl className="mt-3 space-y-2 text-[10px] leading-4">
              <div>
                <dt className="font-semibold text-[#536d62]">Department relevance</dt>
                <dd className="text-[#82918c]">{recommendation.department_relevance}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#536d62]">Matching skills</dt>
                <dd className="text-[#82918c]">
                  {recommendation.matching_skills.length
                    ? recommendation.matching_skills.join(", ")
                    : "None identified"}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#536d62]">Marks / employer cutoff</dt>
                <dd className="text-[#82918c]">{recommendation.academic_eligibility}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#536d62]">Suitable year / experience level</dt>
                <dd className="text-[#82918c]">{recommendation.suitable_year}</dd>
              </div>
            </dl>
            {recommendation.additional_skills_required.length > 0 && (
              <div className="mt-3 rounded-lg bg-[#fffaf0] p-2.5">
                <h5 className="text-[10px] font-semibold text-[#806b3c]">
                  Additional skills required
                </h5>
                <p className="mt-1 text-[10px] leading-4 text-[#8c7950]">
                  {recommendation.additional_skills_required.join(", ")}
                </p>
              </div>
            )}
          </article>
        ))}
      </div>

      <div className="rounded-xl border border-[#f1e7c9] bg-[#fffaf0] p-3.5">
        <h3 className="text-[11px] font-semibold text-[#6d592e]">
          Missing and suggested skills to learn
        </h3>
        <p className="mt-1.5 text-xs leading-5 text-[#8c7950]">
          {missingSkills.length
            ? missingSkills.join(", ")
            : "No additional skills were identified for these recommendations."}
        </p>
      </div>
    </section>
  );
}
