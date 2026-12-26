import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  FilePlus2,
  Gauge,
  Lightbulb,
  MoreHorizontal,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  WandSparkles,
} from "lucide-react";
import {
  WorkspaceMobileNav,
  WorkspaceSidebar,
} from "@/components/workspace-navigation";

const stats = [
  {
    label: "Resume score",
    value: "78",
    suffix: "/100",
    trend: "+6 this week",
    icon: Gauge,
    tone: "mint",
  },
  {
    label: "Job matches",
    value: "24",
    suffix: " roles",
    trend: "+8 new matches",
    icon: Target,
    tone: "yellow",
  },
  {
    label: "Applications",
    value: "08",
    suffix: " sent",
    trend: "2 in progress",
    icon: BriefcaseBusiness,
    tone: "blue",
  },
  {
    label: "Profile strength",
    value: "72",
    suffix: "%",
    trend: "Almost there",
    icon: TrendingUp,
    tone: "pink",
  },
];

const jobs = [
  {
    role: "Product Designer",
    company: "Northstar Labs",
    detail: "Remote · Full-time",
    match: 94,
    color: "bg-[#dff2e8] text-[#26714f]",
  },
  {
    role: "UX Designer",
    company: "Mosaic",
    detail: "New York, NY · Hybrid",
    match: 89,
    color: "bg-[#fff1cf] text-[#9b6b18]",
  },
  {
    role: "Product Design Associate",
    company: "Fable",
    detail: "Remote · Full-time",
    match: 86,
    color: "bg-[#e6edff] text-[#536cb1]",
  },
];

const resumeBreakdown = [
  { label: "Experience", score: 88, color: "#31a27f" },
  { label: "Skills", score: 76, color: "#63b6a0" },
  { label: "Formatting", score: 72, color: "#e6b849" },
  { label: "Impact", score: 61, color: "#e78c74" },
];

function CareerIllustration() {
  return (
    <svg
      aria-hidden="true"
      className="h-full w-full"
      viewBox="0 0 500 230"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="345" cy="111" r="95" fill="#D5F4E9" />
      <circle cx="345" cy="111" r="72" fill="#E8FAF3" />
      <rect x="295" y="28" width="146" height="120" rx="14" fill="#FFFDF8" />
      <path d="M309 56H427" stroke="#E4ECE6" strokeWidth="5" strokeLinecap="round" />
      <path d="M309 70H398" stroke="#E4ECE6" strokeWidth="5" strokeLinecap="round" />
      <rect x="309" y="85" width="52" height="47" rx="8" fill="#D9F0E7" />
      <path d="M318 119L331 105L341 113L353 96" stroke="#229B85" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="369" y="86" width="58" height="10" rx="5" fill="#F6D878" />
      <rect x="369" y="104" width="45" height="7" rx="3.5" fill="#E3ECE6" />
      <rect x="369" y="118" width="51" height="7" rx="3.5" fill="#E3ECE6" />
      <path d="M268 171H467" stroke="#0D6B66" strokeWidth="8" strokeLinecap="round" />
      <path d="M293 178L281 215M442 178L454 215" stroke="#167A70" strokeWidth="7" strokeLinecap="round" />
      <rect x="352" y="151" width="52" height="7" rx="3.5" fill="#F3C95E" />
      <rect x="367" y="138" width="20" height="16" rx="5" fill="#F1AD81" />
      <path d="M377 154V169" stroke="#F1AD81" strokeWidth="5" strokeLinecap="round" />
      <path d="M378 154L397 166" stroke="#F1AD81" strokeWidth="5" strokeLinecap="round" />
      <circle cx="377" cy="129" r="11" fill="#EFB38D" />
      <path d="M366 127C366 115 383 113 388 124C382 122 376 122 366 127Z" fill="#1B4544" />
      <path d="M361 168C361 154 394 151 400 168V171H361V168Z" fill="#238D7A" />
      <rect x="164" y="144" width="61" height="25" rx="8" fill="#F5C95E" />
      <path d="M176 144V131C176 120 183 113 192 113C201 113 208 120 208 131V144" stroke="#F5C95E" strokeWidth="5" />
      <path d="M194 114V103" stroke="#4E9276" strokeWidth="4" strokeLinecap="round" />
      <path d="M194 108C186 109 181 105 179 98C187 96 192 100 194 108Z" fill="#55A783" />
      <path d="M195 106C197 98 203 94 211 96C210 104 204 108 195 106Z" fill="#74B988" />
      <rect x="228" y="111" width="45" height="59" rx="7" fill="#FFFFFF" />
      <rect x="236" y="121" width="29" height="4" rx="2" fill="#DDE9E2" />
      <rect x="236" y="132" width="20" height="4" rx="2" fill="#DDE9E2" />
      <path d="M237 153L245 145L252 150L264 139" stroke="#E4A74A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M114 57L123 48L132 57L123 66L114 57Z" fill="#F2C957" />
      <circle cx="265" cy="39" r="5" fill="#279D8C" />
      <path d="M278 81V91M273 86H283" stroke="#66B9A5" strokeWidth="3" strokeLinecap="round" />
      <path d="M99 181H145" stroke="#72B8A7" strokeWidth="4" strokeLinecap="round" />
      <path d="M111 194H141" stroke="#A3D8C8" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#c9eee4] p-0 text-[#173c3d] md:p-4 lg:p-6">
      <div
        id="overview"
        className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1600px] overflow-hidden bg-[#f6faf8] shadow-[0_24px_90px_-40px_rgba(16,71,68,0.3)] md:rounded-[26px]"
      >
        <WorkspaceSidebar active="overview" />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#e9efeb] bg-white/80 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <a href="#overview" className="flex items-center gap-2 lg:hidden">
                <span className="flex size-8 items-center justify-center rounded-lg bg-[#0b5557] text-[#b9f1d8]">
                  <Sparkles size={17} />
                </span>
                <span className="text-sm font-bold tracking-tight text-[#16494a]">nextstep.</span>
              </a>
              <span className="hidden text-[13px] text-[#82918c] sm:inline">
                Thursday, December 24
              </span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <label className="hidden h-10 w-56 items-center gap-2 rounded-xl border border-[#e7eeea] bg-[#f8fbf9] px-3 text-[#87958f] md:flex">
                <Search size={16} />
                <input
                  type="search"
                  placeholder="Search anything"
                  aria-label="Search anything"
                  className="w-full bg-transparent text-xs text-[#234545] outline-none placeholder:text-[#9aa8a2]"
                />
                <kbd className="rounded border border-[#e0e8e3] bg-white px-1.5 py-0.5 text-[9px]">⌘ K</kbd>
              </label>
              <button
                type="button"
                aria-label="Notifications"
                className="relative flex size-10 items-center justify-center rounded-xl border border-[#e7eeea] bg-white text-[#56706a] transition-colors hover:bg-[#f1f8f4]"
              >
                <Bell size={17} />
                <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#f07869] ring-2 ring-white" />
              </button>
              <button type="button" className="flex items-center gap-2 rounded-xl p-1.5 pl-2 transition-colors hover:bg-[#f1f8f4]" aria-label="Alex Morgan profile">
                <span className="flex size-8 items-center justify-center rounded-full bg-[#f1d6b7] text-[11px] font-bold text-[#6d4730]">AM</span>
                <span className="hidden text-left sm:block">
                  <span className="block text-[11px] font-semibold text-[#244545]">Alex Morgan</span>
                  <span className="block text-[9px] text-[#82918c]">Free plan</span>
                </span>
                <ChevronDown size={14} className="hidden text-[#82918c] sm:block" />
              </button>
            </div>
          </header>

          <WorkspaceMobileNav active="overview" />

          <div className="flex-1 overflow-hidden">
            <div className="mx-auto max-w-[1380px] space-y-5 px-4 py-5 sm:px-6 sm:py-6 lg:space-y-6 lg:px-8 lg:py-7">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.12em] text-[#30927f] uppercase">
                    Your career workspace
                  </p>
                  <h1 className="mt-1.5 text-[25px] leading-tight font-semibold tracking-[-0.045em] text-[#153d3f] sm:text-[29px]">
                    Good morning, Alex <span aria-hidden="true">👋</span>
                  </h1>
                  <p className="mt-1 text-[12px] text-[#82918c]">
                    A little progress today gets you closer to your next role.
                  </p>
                </div>
                <a href="/resume" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0d7771] px-4 text-[12px] font-semibold text-white shadow-sm shadow-[#0d7771]/20 transition-colors hover:bg-[#096862]">
                  <FilePlus2 size={15} /> New resume
                </a>
              </div>

              <section className="relative min-h-[178px] overflow-hidden rounded-[20px] bg-gradient-to-r from-[#c8eee2] via-[#c8eee2] to-[#a6e2d6] px-5 py-5 sm:px-7 sm:py-6">
                <div className="relative z-10 max-w-[53%] sm:max-w-[48%]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-2.5 py-1 text-[9px] font-semibold tracking-wide text-[#247766]">
                    <Sparkles size={11} /> YOUR NEXT CHAPTER
                  </span>
                  <h2 className="mt-3 text-[20px] leading-[1.14] font-semibold tracking-[-0.045em] text-[#10484a] sm:text-[25px]">
                    Let your experience do the talking.
                  </h2>
                  <p className="mt-2 max-w-[310px] text-[11px] leading-4 text-[#437571] sm:text-xs sm:leading-5">
                    Your resume has a strong foundation. Let&apos;s make your best work stand out.
                  </p>
                  <a href="#insights" className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0b6d64] hover:text-[#084f4b]">
                    Review my insights <ArrowRight size={13} />
                  </a>
                </div>
                <div className="absolute inset-y-0 right-0 w-[56%] sm:w-[52%]">
                  <CareerIllustration />
                </div>
                <div className="absolute bottom-4 right-[4%] hidden rounded-xl border border-white/80 bg-white/90 p-2.5 shadow-lg shadow-[#1c6a5a]/10 sm:block">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-[#e1f4e9] text-[#21866b]">
                      <TrendingUp size={16} />
                    </span>
                    <span>
                      <span className="block text-[9px] font-medium text-[#71847c]">Resume score</span>
                      <span className="mt-0.5 block text-[15px] leading-none font-bold text-[#174c48]">78 <span className="text-[9px] font-medium text-[#8a9b91]">/ 100</span></span>
                    </span>
                    <span className="ml-1 rounded-full bg-[#e8f6df] px-1.5 py-1 text-[9px] font-semibold text-[#4c8b54]">+6</span>
                  </div>
                </div>
              </section>

              <section aria-label="Career statistics" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {stats.map(({ label, value, suffix, trend, icon: Icon, tone }) => (
                  <article key={label} className="rounded-2xl border border-[#e9efeb] bg-white p-3.5 shadow-[0_2px_8px_rgba(30,75,60,0.025)] sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium text-[#768780] sm:text-[11px]">{label}</span>
                      <span className={`flex size-8 items-center justify-center rounded-[10px] ${
                        tone === "mint" ? "bg-[#e2f5eb] text-[#27816a]" :
                        tone === "yellow" ? "bg-[#fff3d4] text-[#bd8b28]" :
                        tone === "blue" ? "bg-[#e7efff] text-[#5c78bd]" :
                        "bg-[#ffe9e8] text-[#d17673]"
                      }`}>
                        <Icon size={15} />
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-[24px] leading-none font-semibold tracking-[-0.05em] text-[#183f40]">{value}</span>
                      <span className="text-[10px] text-[#82918c]">{suffix}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-1 text-[9px] font-medium text-[#438c70]">
                      <ArrowUpRight size={11} /> {trend}
                    </div>
                  </article>
                ))}
              </section>

              <div className="grid gap-4 xl:grid-cols-[1.45fr_0.85fr]">
                <section id="insights" className="rounded-2xl border border-[#e9efeb] bg-white p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#e2f5eb] text-[#27816a]">
                          <WandSparkles size={16} />
                        </span>
                        <h2 className="text-[13px] font-semibold text-[#194647]">AI resume insights</h2>
                      </div>
                      <p className="mt-2 text-[10px] text-[#86948e]">A quick look at what&apos;s working and what to polish.</p>
                    </div>
                    <button type="button" aria-label="More resume insight options" className="flex size-8 items-center justify-center rounded-lg text-[#82918c] hover:bg-[#f3f8f5]">
                      <MoreHorizontal size={18} />
                    </button>
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-[0.75fr_1.25fr]">
                    <div className="flex min-h-[170px] flex-col justify-between rounded-xl bg-[#e9f7ef] p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-[#3d765d]">Overall score</span>
                        <span className="rounded-full bg-white/70 px-2 py-1 text-[9px] font-semibold text-[#579071]">Good start</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="relative flex size-[76px] items-center justify-center rounded-full" style={{ background: "conic-gradient(#279b7f 0deg 281deg, #cce8d9 281deg 360deg)" }}>
                          <div className="flex size-[61px] flex-col items-center justify-center rounded-full bg-[#e9f7ef]">
                            <span className="text-[21px] leading-none font-bold tracking-tight text-[#195d51]">78</span>
                            <span className="mt-1 text-[8px] font-medium text-[#6c8c7c]">out of 100</span>
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold text-[#285c4c]">Looking promising</p>
                          <p className="mt-1 max-w-[112px] text-[9px] leading-4 text-[#6f8b7c]">
                            A few targeted edits could make your profile shine.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-[9px] font-semibold text-[#3c896d]">
                        <TrendingUp size={12} /> Up 6 points this week
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#edf1ee] p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-[10px] font-semibold text-[#4f6961]">Resume breakdown</p>
                        <span className="text-[9px] text-[#91a099]">4 categories</span>
                      </div>
                      <div className="space-y-3">
                        {resumeBreakdown.map(({ label, score, color }) => (
                          <div key={label}>
                            <div className="mb-1.5 flex items-center justify-between text-[9px]">
                              <span className="font-medium text-[#657970]">{label}</span>
                              <span className="font-semibold text-[#3a5c53]">{score}%</span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[#edf2ef]">
                              <div className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: color }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[#f1e7c9] bg-[#fffaf0] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#fff0c8] text-[#b7821e]">
                        <Lightbulb size={14} />
                      </span>
                      <div>
                        <p className="text-[10px] font-semibold text-[#6d592e]">Add more measurable impact</p>
                        <p className="mt-1 max-w-xl text-[9px] leading-4 text-[#8c7950]">
                          Highlighting outcomes helps employers understand the difference your work made.
                        </p>
                      </div>
                    </div>
                    <a href="/resume" className="inline-flex shrink-0 items-center gap-1 text-[9px] font-bold text-[#94702b] hover:text-[#6d592e]">
                      Improve resume <ArrowRight size={12} />
                    </a>
                  </div>
                </section>

                <section id="profile" className="flex flex-col rounded-2xl border border-[#e9efeb] bg-white p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#fff0d3] text-[#b7821e]">
                        <CalendarDays size={15} />
                      </span>
                      <h2 className="text-[13px] font-semibold text-[#194647]">Your next steps</h2>
                    </div>
                    <span className="rounded-full bg-[#f2f6f3] px-2 py-1 text-[9px] font-medium text-[#82918c]">2 of 4 done</span>
                  </div>
                  <p className="mt-2 text-[10px] text-[#86948e]">Small wins add up. Keep your momentum going.</p>

                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#edf2ef]">
                    <div className="h-full w-1/2 rounded-full bg-[#32a184]" />
                  </div>

                  <div className="mt-4 flex-1 space-y-1">
                    <div className="flex items-center gap-2.5 rounded-xl bg-[#f5faf7] px-2.5 py-2">
                      <span className="flex size-5 items-center justify-center rounded-full bg-[#2d9a7c] text-white"><Check size={11} strokeWidth={3} /></span>
                      <span className="flex-1 text-[10px] font-medium text-[#658078] line-through decoration-[#a5b7ae]">Add your work experience</span>
                      <span className="text-[8px] font-medium text-[#81a092]">DONE</span>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-xl bg-[#f5faf7] px-2.5 py-2">
                      <span className="flex size-5 items-center justify-center rounded-full bg-[#2d9a7c] text-white"><Check size={11} strokeWidth={3} /></span>
                      <span className="flex-1 text-[10px] font-medium text-[#658078] line-through decoration-[#a5b7ae]">Choose your target role</span>
                      <span className="text-[8px] font-medium text-[#81a092]">DONE</span>
                    </div>
                    <a href="/profile" className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-[#f5faf7]">
                      <span className="size-5 rounded-full border-2 border-[#d5e2da]" />
                      <span className="flex-1 text-[10px] font-medium text-[#4e6b61]">Add a professional summary</span>
                      <ArrowRight size={12} className="text-[#8fa299]" />
                    </a>
                    <a href="/profile" className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-[#f5faf7]">
                      <span className="size-5 rounded-full border-2 border-[#d5e2da]" />
                      <span className="flex-1 text-[10px] font-medium text-[#4e6b61]">Add your top skills</span>
                      <ArrowRight size={12} className="text-[#8fa299]" />
                    </a>
                  </div>
                  <a href="/profile" className="mt-2 flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#dcebe3] text-[10px] font-semibold text-[#287764] transition-colors hover:bg-[#f2faf6]">
                    Complete my profile <ArrowUpRight size={13} />
                  </a>
                </section>
              </div>

              <section id="jobs" className="overflow-hidden rounded-2xl border border-[#e9efeb] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#e7efff] text-[#6079b6]">
                        <BriefcaseBusiness size={15} />
                      </span>
                      <h2 className="text-[13px] font-semibold text-[#194647]">Job matches for you</h2>
                      <span className="rounded-full bg-[#edf7ef] px-2 py-0.5 text-[9px] font-semibold text-[#4c906d]">24 new</span>
                    </div>
                    <p className="mt-1.5 pl-10 text-[10px] text-[#86948e]">Roles that line up with your experience and interests.</p>
                  </div>
                  <a href="#jobs" className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#25816f] hover:text-[#14594f]">
                    View all matches <ArrowRight size={12} />
                  </a>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[610px] border-t border-[#edf1ee] text-left">
                    <thead>
                      <tr className="bg-[#f8fbf9] text-[9px] font-medium text-[#8a9992]">
                        <th className="px-5 py-2.5 font-medium">ROLE</th>
                        <th className="px-4 py-2.5 font-medium">WORKPLACE</th>
                        <th className="px-4 py-2.5 font-medium">MATCH</th>
                        <th className="px-4 py-2.5 font-medium">STATUS</th>
                        <th className="px-5 py-2.5 text-right font-medium">ACTION</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eff3f0]">
                      {jobs.map(({ role, company, detail, match, color }) => (
                        <tr key={role} className="text-[10px] transition-colors hover:bg-[#fbfdfc]">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2.5">
                              <span className={`flex size-8 items-center justify-center rounded-lg text-[10px] font-bold ${color}`}>
                                {company.slice(0, 1)}
                              </span>
                              <span>
                                <span className="block font-semibold text-[#36554d]">{role}</span>
                                <span className="mt-0.5 block text-[9px] text-[#91a098]">{company}</span>
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#74867e]">{detail}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 font-semibold text-[#39846a]">
                              <span className="size-1.5 rounded-full bg-[#48ac85]" /> {match}% match
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-[#eaf6ed] px-2 py-1 text-[9px] font-medium text-[#458363]">Great fit</span>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <a href="#insights" className="inline-flex items-center gap-1 font-semibold text-[#378574] hover:text-[#135e57]">
                              View role <ArrowUpRight size={12} />
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <footer id="help" className="flex flex-wrap items-center justify-between gap-2 pb-1 text-[9px] text-[#97a49d]">
                <span>Nextstep · Your next opportunity starts here</span>
                <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-[#60b58c]" /> All caught up</span>
              </footer>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
