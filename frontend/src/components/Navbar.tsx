"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bot,
  Calculator,
  CalendarHeart,
  Landmark,
  LayoutDashboard,
  MapPin,
  Menu,
  UserCircle2,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { useApp } from "@/context/AppContext";

export const APP_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/assistant", label: "AI Assistant", icon: Bot },
  { href: "/discover", label: "Find Healthcare", icon: MapPin },
  { href: "/estimator", label: "Cost Estimator", icon: Calculator },
  { href: "/planner", label: "Health Planner", icon: CalendarHeart },
  { href: "/schemes", label: "Government Schemes", icon: Landmark },
  { href: "/profile", label: "Profile", icon: UserCircle2 },
];

export function Navbar({ variant = "app" }: { variant?: "public" | "app" }) {
  const pathname = usePathname();
  const { user, backendHealth } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Logo href={variant === "app" ? "/dashboard" : "/"} size="sm" />

        {variant === "public" ? (
          <>
            <nav
              aria-label="Primary"
              className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"
            >
              <a
                href="#features"
                className="transition-colors hover:text-teal-700"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                className="transition-colors hover:text-teal-700"
              >
                How It Works
              </a>
              <a
                href="#rural-urban"
                className="transition-colors hover:text-teal-700"
              >
                Rural &amp; Urban Access
              </a>
            </nav>
            <div className="hidden items-center gap-3 md:flex">
              <Link
                href="/auth?mode=login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              >
                Log in
              </Link>
              <Link
                href="/auth?mode=signup"
                className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                Get Started
              </Link>
            </div>
          </>
        ) : (
          <>
            <nav
              aria-label="Application"
              className="hidden items-center gap-1 lg:flex"
            >
              {APP_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                      active
                        ? "bg-teal-50 text-teal-800 ring-1 ring-teal-200"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="hidden items-center gap-2 lg:flex">
              <span
                title={
                  backendHealth
                    ? `API Online (${backendHealth.llm_provider})`
                    : "API Offline"
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  backendHealth
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    backendHealth ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {backendHealth ? "API Live" : "Local Mode"}
              </span>
              {!user && (
                <Link
                  href="/auth?mode=login"
                  className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Sign In
                </Link>
              )}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          {variant === "public" ? (
            <div className="flex flex-col gap-2">
              <a
                href="#features"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                How It Works
              </a>
              <a
                href="#rural-urban"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Rural &amp; Urban Access
              </a>
              <div className="mt-2 flex gap-2">
                <Link
                  href="/auth?mode=login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  Log in
                </Link>
                <Link
                  href="/auth?mode=signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl bg-teal-700 px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Get Started
                </Link>
              </div>
            </div>
          ) : (
            <nav aria-label="Mobile Application" className="grid gap-1">
              {APP_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                      active
                        ? "bg-teal-50 text-teal-800"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      )}
    </header>
  );
}
