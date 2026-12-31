import { BadgeCheck, CircleX, ScanSearch } from "lucide-react";
import type { ATSRequirement, ATSScanReport } from "@/lib/resume-service";

function ScoreCard({ label, score }: { label: string; score: number | null }) {
  return (
    <article className="rounded-xl border border-[#edf1ee] bg-[#fbfdfc] p-3">
      <p className="text-[10px] font-medium text-[#71847b]">{label}</p>
      <p className="mt-1 text-lg font-bold text-[#2e6354]">
        {score === null ? "N/A" : `${score}%`}
      </p>
    </article>
  );
}

function Requirements({
  title,
  items,
}: {
  title: string;
  items: ATSRequirement[];
}) {
  if (items.length === 0) return null;

  return (
    <section>
      <h3 className="text-xs font-semibold text-[#31584d]">{title}</h3>
      <ul className="mt-2 space-y-2">
        {items.map((item, index) => {
          const matched = item.evidence !== null;
          const Icon = matched ? BadgeCheck : CircleX;
          return (
            <li
              key={`${item.requirement}-${index}`}
              className="rounded-lg border border-[#edf1ee] px-3 py-2"
            >
              <div className="flex items-start gap-2">
                <Icon
                  size={14}
                  className={`mt-0.5 shrink-0 ${matched ? "text-[#32a184]" : "text-[#df8574]"}`}
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#45645a]">
                    {item.requirement}
                    <span className="ml-1.5 rounded-full bg-[#f2f6f3] px-1.5 py-0.5 text-[9px] font-medium text-[#71847b]">
                      {item.importance}
                    </span>
                  </p>
                  <p className="mt-1 text-[10px] leading-4 text-[#82918c]">
                    {matched
                      ? `Resume evidence: “${item.evidence}”`
                      : "No supporting resume text found"}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function ATSScanResults({
  report,
  title,
}: {
  report: ATSScanReport;
  title: string;
}) {
  return (
    <section
      id="ats-scan-results"
      aria-labelledby="ats-scan-title"
      className="space-y-4 rounded-2xl border border-[#dcebe3] bg-white p-4 shadow-[0_8px_30px_-24px_rgba(16,71,68,0.28)] sm:p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.12em] text-[#30927f] uppercase">
            <ScanSearch size={13} /> ATS scanner
          </p>
          <h2 id="ats-scan-title" className="mt-1 text-base font-semibold text-[#214647]">
            {report.role_title} match for {title}
          </h2>
          <p className="mt-1 text-[10px] leading-4 text-[#82918c]">
            Ollama compares listed job requirements with text evidence in your resume. This is a guidance score, not a hiring decision.
          </p>
        </div>
        <span className="rounded-full bg-[#edf7f1] px-2.5 py-1 text-[10px] font-semibold text-[#347862]">
          {report.model}
        </span>
      </header>

      <div className="rounded-xl bg-[#f7fbf9] p-4 text-center">
        <p className="text-[10px] font-medium text-[#71847b]">Overall ATS match</p>
        <p className="mt-1 text-3xl font-bold text-[#2e6354]">{report.overall_score}%</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <ScoreCard label="Qualifications" score={report.qualification_score} />
        <ScoreCard label="Skills" score={report.skill_score} />
        <ScoreCard label="Keywords" score={report.keyword_score} />
      </div>

      <p className="text-[10px] leading-4 text-[#82918c]">
        Overall weighting: qualifications 50%, skills 40%, keywords 10%. Required items count twice as much as preferred items in each category; unavailable categories are excluded.
      </p>

      <div className="grid gap-4 lg:grid-cols-3">
        <Requirements title="Qualifications" items={report.qualifications} />
        <Requirements title="Skills" items={report.skills} />
        <Requirements title="Keywords" items={report.keywords} />
      </div>
    </section>
  );
}
