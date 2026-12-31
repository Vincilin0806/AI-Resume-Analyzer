"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle, LockKeyhole, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { registerUser } from "@/lib/auth-service";
import { useAuth } from "@/lib/auth-context";

type AuthMode = "login" | "signup";

export default function LoginPage() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [department, setDepartment] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signup") {
        await registerUser({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          department: department.trim(),
          college_name: collegeName.trim(),
          academic_year: academicYear.trim(),
        });
        setMode("login");
        setPassword("");
        setConfirmPassword("");
        setNotice("Account created. Sign in with your new credentials.");
      } else {
        await signIn(email.trim(), password);
        router.replace("/");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The request could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  const fieldClass =
    "h-11 w-full rounded-xl border border-[#dcebe3] bg-white px-3.5 text-sm text-[#31514a] outline-none transition placeholder:text-[#9aa9a2] focus:border-[#65ad91] focus:ring-2 focus:ring-[#d9efe2]";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#eaf6ef] px-4 py-8 text-[#173c3d]">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-white bg-white shadow-[0_25px_90px_-40px_rgba(16,71,68,0.28)] lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-[#073d43] p-10 text-white lg:flex">
          <div className="absolute -right-20 top-24 size-72 rounded-full border-[32px] border-white/[0.04]" />
          <div className="absolute -bottom-28 -left-20 size-80 rounded-full border-[38px] border-[#17a58e]/15" />
          <div className="relative z-10 flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#17a58e]">
              <Sparkles size={20} />
            </span>
            <span className="text-xl font-semibold tracking-tight">nextstep.</span>
          </div>
          <div className="relative z-10 max-w-sm">
            <p className="text-xs font-semibold tracking-[0.18em] text-[#8ce2c4] uppercase">
              Your career workspace
            </p>
            <h1 className="mt-4 text-4xl leading-tight font-semibold tracking-[-0.045em]">
              Make your next move with confidence.
            </h1>
            <p className="mt-4 text-sm leading-6 text-[#b3d2cb]">
              Keep your resume, career profile, and personalized job insights together in one private workspace.
            </p>
          </div>
          <p className="relative z-10 text-xs text-[#8eadaa]">
            Your account keeps your career data private.
          </p>
        </aside>

        <section className="flex items-center justify-center px-5 py-8 sm:px-10 lg:px-12">
          <div className="w-full max-w-md">
            <div className="mb-7 flex items-center gap-2.5 lg:hidden">
              <span className="flex size-9 items-center justify-center rounded-xl bg-[#0b5557] text-[#b9f1d8]">
                <Sparkles size={18} />
              </span>
              <span className="text-lg font-bold tracking-tight text-[#16494a]">nextstep.</span>
            </div>
            <p className="text-xs font-semibold tracking-[0.14em] text-[#30927f] uppercase">
              {mode === "login" ? "Welcome back" : "Get started"}
            </p>
            <h2 className="mt-2 text-[30px] font-semibold tracking-[-0.045em] text-[#153d3f]">
              {mode === "login" ? "Sign in to your account" : "Create your account"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#82918c]">
              {mode === "login"
                ? "Continue to your resume and career dashboard."
                : "Set up your profile to get started with your career workspace."}
            </p>

            <div className="mt-6 grid grid-cols-2 rounded-xl bg-[#f1f7f3] p-1">
              <button
                type="button"
                onClick={() => changeMode("login")}
                aria-pressed={mode === "login"}
                className={`h-9 rounded-lg text-xs font-semibold transition ${mode === "login" ? "bg-white text-[#1d6e5c] shadow-sm" : "text-[#82918c]"}`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => changeMode("signup")}
                aria-pressed={mode === "signup"}
                className={`h-9 rounded-lg text-xs font-semibold transition ${mode === "signup" ? "bg-white text-[#1d6e5c] shadow-sm" : "text-[#82918c]"}`}
              >
                Sign up
              </button>
            </div>

            {notice && (
              <p role="status" className="mt-4 rounded-xl border border-[#cce8d8] bg-[#eff9f2] px-3.5 py-3 text-xs leading-5 text-[#327653]">
                {notice}
              </p>
            )}
            {error && (
              <p role="alert" className="mt-4 rounded-xl border border-[#f1d4ce] bg-[#fff4f1] px-3.5 py-3 text-xs leading-5 text-[#9b423b]">
                {error}
              </p>
            )}

            <form onSubmit={submit} className="mt-5 space-y-3.5">
              {mode === "signup" && (
                <>
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">Full name</span>
                    <input className={fieldClass} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={120} />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">Department</span>
                      <input className={fieldClass} value={department} onChange={(event) => setDepartment(event.target.value)} required maxLength={160} />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">Academic year</span>
                      <input className={fieldClass} value={academicYear} onChange={(event) => setAcademicYear(event.target.value)} placeholder="e.g. Final Year" required maxLength={80} />
                    </label>
                  </div>
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">College name</span>
                    <input className={fieldClass} autoComplete="organization" value={collegeName} onChange={(event) => setCollegeName(event.target.value)} required maxLength={180} />
                  </label>
                </>
              )}
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">Email address</span>
                <input className={fieldClass} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">Password</span>
                <input className={fieldClass} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={mode === "signup" ? 8 : 1} maxLength={128} />
              </label>
              {mode === "signup" && (
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">Confirm password</span>
                  <input className={fieldClass} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={8} maxLength={128} />
                </label>
              )}
              <button
                type="submit"
                disabled={busy}
                className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0d7771] text-sm font-semibold text-white shadow-sm shadow-[#0d7771]/20 transition hover:bg-[#096862] disabled:cursor-wait disabled:opacity-60"
              >
                {busy ? <LoaderCircle size={17} className="animate-spin" /> : mode === "login" ? <LockKeyhole size={16} /> : null}
                {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
                {!busy && mode === "signup" && <ArrowRight size={16} />}
              </button>
            </form>
            <p className="mt-5 text-center text-[11px] leading-5 text-[#8b9992]">
              Your account is protected with secure, server-managed sessions.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
