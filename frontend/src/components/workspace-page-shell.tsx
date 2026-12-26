import Link from "next/link";
import {
  Bell,
  ChevronDown,
  Search,
  Sparkles,
} from "lucide-react";
import {
  WorkspaceMobileNav,
  WorkspaceSidebar,
  type WorkspaceSection,
} from "@/components/workspace-navigation";

export default function WorkspacePageShell({
  active,
  children,
}: {
  active: WorkspaceSection;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#c9eee4] p-0 text-[#173c3d] md:p-4 lg:p-6">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1600px] overflow-hidden bg-[#f6faf8] shadow-[0_24px_90px_-40px_rgba(16,71,68,0.3)] md:rounded-[26px]">
        <WorkspaceSidebar active={active} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#e9efeb] bg-white/80 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 lg:hidden">
                <span className="flex size-8 items-center justify-center rounded-lg bg-[#0b5557] text-[#b9f1d8]">
                  <Sparkles size={17} />
                </span>
                <span className="text-sm font-bold tracking-tight text-[#16494a]">
                  nextstep.
                </span>
              </Link>
              <span className="hidden text-[13px] text-[#82918c] sm:inline">
                Your career workspace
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
                <kbd className="rounded border border-[#e0e8e3] bg-white px-1.5 py-0.5 text-[9px]">
                  ⌘ K
                </kbd>
              </label>
              <button
                type="button"
                aria-label="Notifications"
                className="relative flex size-10 items-center justify-center rounded-xl border border-[#e7eeea] bg-white text-[#56706a] transition-colors hover:bg-[#f1f8f4]"
              >
                <Bell size={17} />
                <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#f07869] ring-2 ring-white" />
              </button>
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-xl p-1.5 pl-2 transition-colors hover:bg-[#f1f8f4]"
                aria-label="Open My Profile"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-[#f1d6b7] text-[11px] font-bold text-[#6d4730]">
                  AM
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-[11px] font-semibold text-[#244545]">
                    My account
                  </span>
                  <span className="block text-[9px] text-[#82918c]">
                    Profile settings
                  </span>
                </span>
                <ChevronDown size={14} className="hidden text-[#82918c] sm:block" />
              </Link>
            </div>
          </header>
          <WorkspaceMobileNav active={active} />
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </div>
      </div>
    </main>
  );
}
