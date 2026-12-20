import Link from "next/link";
import { ArrowLeft, Clock, CheckCircle2 } from "lucide-react";
import { AppShell } from "./AppShell";

interface PendingModulePageProps {
  title: string;
  subtitle: string;
  milestone: string;
  plannedCapabilities: string[];
}

export function PendingModulePage({
  title,
  subtitle,
  milestone,
  plannedCapabilities,
}: PendingModulePageProps) {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Patient Dashboard
        </Link>

        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
            <Clock className="h-3.5 w-3.5" />
            Pending Backend Module ({milestone})
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 text-base text-slate-600">{subtitle}</p>

          <div className="mt-6 rounded-2xl bg-slate-50 p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Scheduled Capabilities
            </h2>
            <ul className="mt-3 space-y-2.5">
              {plannedCapabilities.map((cap) => (
                <li
                  key={cap}
                  className="flex items-start gap-2.5 text-sm text-slate-700"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Return to Dashboard
            </Link>
            <Link
              href="/onboarding"
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Update Preferences
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
