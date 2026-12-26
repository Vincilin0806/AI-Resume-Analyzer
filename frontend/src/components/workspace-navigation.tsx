import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CircleHelp,
  FileText,
  LayoutDashboard,
  LogOut,
  Settings2,
  Sparkles,
  UserRound,
  Zap,
} from "lucide-react";

export type WorkspaceSection =
  | "overview"
  | "resume"
  | "profile"
  | "analysis"
  | "jobs";

const navigationItems = [
  { id: "overview", label: "Overview", href: "/", icon: LayoutDashboard },
  { id: "resume", label: "My Resume", href: "/resume", icon: FileText },
  { id: "profile", label: "My Profile", href: "/profile", icon: UserRound },
  { id: "analysis", label: "AI Analysis", href: "/#insights", icon: Sparkles },
  { id: "jobs", label: "Job Matches", href: "/#jobs", icon: BriefcaseBusiness },
] as const;

export function WorkspaceSidebar({
  active,
}: {
  active: WorkspaceSection;
}) {
  return (
    <aside className="hidden w-[225px] shrink-0 flex-col bg-[#073d43] px-4 py-6 text-white lg:flex">
      <Link href="/" className="mb-9 flex items-center gap-2.5 px-2">
        <span className="flex size-9 items-center justify-center rounded-xl bg-[#17a58e] text-white">
          <Sparkles size={19} />
        </span>
        <span className="text-[17px] font-semibold tracking-[-0.06em]">
          nextstep<span className="text-[#8ce2c4]">.</span>
        </span>
      </Link>

      <p className="px-3 text-[10px] font-semibold tracking-[0.16em] text-[#86aeb0] uppercase">
        Workspace
      </p>
      <nav aria-label="Main navigation" className="mt-3 space-y-1">
        {navigationItems.map(({ id, label, href, icon: Icon }) => (
          <Link
            key={id}
            href={href}
            aria-current={active === id ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${
              active === id
                ? "bg-[#177e78] text-white shadow-sm shadow-[#042f34]/30"
                : "text-[#b3c9c8] hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon size={17} strokeWidth={1.8} />
            {label}
            {id === "analysis" && (
              <span className="ml-auto rounded-full bg-[#f2cf65] px-1.5 py-0.5 text-[9px] font-bold text-[#5b4b1f]">
                NEW
              </span>
            )}
          </Link>
        ))}
      </nav>

      <p className="mb-3 mt-9 px-3 text-[10px] font-semibold tracking-[0.16em] text-[#86aeb0] uppercase">
        Preferences
      </p>
      <nav aria-label="Preferences" className="space-y-1">
        <Link
          href="/#profile"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-[#b3c9c8] transition-colors hover:bg-white/10 hover:text-white"
        >
          <Settings2 size={17} strokeWidth={1.8} /> Settings
        </Link>
        <Link
          href="/#help"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-[#b3c9c8] transition-colors hover:bg-white/10 hover:text-white"
        >
          <CircleHelp size={17} strokeWidth={1.8} /> Help center
        </Link>
      </nav>

      <div className="mt-auto">
        <div className="relative overflow-hidden rounded-2xl bg-[#0d5557] p-4">
          <span className="absolute -right-4 -top-5 size-20 rounded-full border-[10px] border-[#19716d]/60" />
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#d4f18e] text-[#245b4e]">
            <Zap size={16} fill="currentColor" />
          </span>
          <p className="mt-3 text-[13px] font-semibold">Make your next move</p>
          <p className="mt-1 text-[11px] leading-4 text-[#b5d6cd]">
            Your resume is one edit away from an even stronger story.
          </p>
          <Link
            href="/#insights"
            className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#d9f3a5]"
          >
            See what to improve <ArrowRight size={13} />
          </Link>
        </div>
        <Link
          href="/"
          className="mt-4 flex items-center gap-3 rounded-xl px-2 py-2 text-[12px] font-medium text-[#b3c9c8] hover:bg-white/10"
        >
          <LogOut size={16} /> Sign out
        </Link>
      </div>
    </aside>
  );
}

export function WorkspaceMobileNav({
  active,
}: {
  active: WorkspaceSection;
}) {
  return (
    <nav
      aria-label="Main navigation"
      className="flex items-center gap-2 overflow-x-auto border-b border-[#e9efeb] bg-[#0b454a] px-4 py-2.5 text-[11px] font-medium text-[#d8efea] lg:hidden"
    >
      {navigationItems.map(({ id, label, href }) => (
        <Link
          key={id}
          href={href}
          aria-current={active === id ? "page" : undefined}
          className={`shrink-0 rounded-lg px-3 py-1.5 ${
            active === id ? "bg-white/15 text-white" : "text-[#b2d2cb]"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
