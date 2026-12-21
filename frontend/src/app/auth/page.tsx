"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useApp } from "@/context/AppContext";

type AuthMode = "login" | "signup" | "forgot";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { registerUser, loginUser, t } = useApp();

  const initialMode = (searchParams.get("mode") as AuthMode) || "login";
  const [mode, setMode] = useState<AuthMode>(
    ["login", "signup", "forgot"].includes(initialMode) ? initialMode : "login"
  );

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const paramMode = searchParams.get("mode") as AuthMode;
    if (paramMode && ["login", "signup", "forgot"].includes(paramMode)) {
      setMode(paramMode);
      setError(null);
      setSuccessMsg(null);
    }
  }, [searchParams]);

  const validate = (): string | null => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return t("auth.errEmail");
    }
    if (mode === "forgot") return null;

    if (mode === "signup" && fullName.trim().length < 2) {
      return t("auth.errName");
    }
    if (password.length < 8) {
      return t("auth.errPassword");
    }
    if (mode === "signup" && password !== confirmPassword) {
      return t("auth.errMatch");
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "forgot") {
        const res = await fetch(`${API_BASE}/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        });
        const data = await res.json();
        setSuccessMsg(
          data.message ||
            "Password reset is not active in Local Development Mode."
        );
        return;
      }

      if (mode === "signup") {
        await registerUser(fullName.trim(), email.trim(), password);
        router.push("/onboarding");
      } else {
        await loginUser(email.trim(), password);
        router.push("/dashboard");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Authentication failed. Please ensure the backend API is running."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5">
      <div className="mb-4 flex items-center justify-between">
        <Logo href="/" size="sm" />
        <LanguageSwitcher compact />
      </div>

      {/* Mode Switcher */}
      <div className="mb-6 grid grid-cols-3 rounded-2xl bg-slate-100 p-1 text-xs font-bold">
        {(
          [
            { id: "login", label: t("auth.loginTab") },
            { id: "signup", label: t("auth.signupTab") },
            { id: "forgot", label: t("auth.forgotTab") },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setMode(tab.id);
              setError(null);
              setSuccessMsg(null);
            }}
            className={`rounded-xl py-2 transition-all ${
              mode === tab.id
                ? "bg-white text-teal-800 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <h1 className="text-xl font-extrabold text-slate-900">
        {mode === "login" && t("auth.welcomeBack")}
        {mode === "signup" && t("auth.createAccount")}
        {mode === "forgot" && t("auth.passwordRecovery")}
      </h1>
      <p className="mt-1 text-xs text-slate-500">
        {mode === "login" &&
          "Sign in with your backend-verified account to access your profile."}
        {mode === "signup" &&
          "Register securely with hashed credentials and HttpOnly session."}
        {mode === "forgot" &&
          "Check password reset availability for your account."}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 ring-1 ring-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        {mode === "signup" && (
          <div>
            <label
              htmlFor="auth-name"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Full Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="auth-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
        </div>

        {mode !== "forgot" && (
          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>
        )}

        {mode === "signup" && (
          <div>
            <label
              htmlFor="auth-confirm"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Confirm Password
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="auth-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-teal-800 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Please wait...
            </>
          ) : (
            <>
              {mode === "login" && t("auth.signInBtn")}
              {mode === "signup" && t("auth.signUpBtn")}
              {mode === "forgot" && t("auth.resetBtn")}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-5 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
        <span>
          <strong>Local Development Auth Mode:</strong> Uses FastAPI PBKDF2
          password hashing, SQLite sessions, and <code>HttpOnly</code> cookies
          (not production Supabase Auth).
        </span>
      </div>

      <p className="mt-4 text-center text-xs text-slate-500">
        <Link href="/" className="font-semibold text-teal-700 hover:underline">
          ← {t("auth.backHome")}
        </Link>
      </p>
    </div>
  );
}

export default function AuthPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-teal-50/30 to-emerald-50/40 px-4 py-12">
      <Suspense
        fallback={
          <div className="rounded-2xl bg-white p-8 text-sm text-slate-500 shadow">
            Loading authentication...
          </div>
        }
      >
        <AuthFormContent />
      </Suspense>
    </div>
  );
}
