import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo showTagline />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
              An AI-powered healthcare access and navigation platform helping
              rural and urban families discover nearby facilities, understand
              treatment costs, and unlock government health schemes.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/dashboard" className="hover:text-teal-700">
                  Patient Dashboard
                </Link>
              </li>
              <li>
                <Link href="/discover" className="hover:text-teal-700">
                  Find Healthcare
                </Link>
              </li>
              <li>
                <Link href="/estimator" className="hover:text-teal-700">
                  Cost Estimator
                </Link>
              </li>
              <li>
                <Link href="/schemes" className="hover:text-teal-700">
                  Government Schemes
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Get Started
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/auth?mode=signup" className="hover:text-teal-700">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/auth?mode=login" className="hover:text-teal-700">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/onboarding" className="hover:text-teal-700">
                  Rural / Urban Onboarding
                </Link>
              </li>
              <li>
                <Link href="/assistant" className="hover:text-teal-700">
                  Bilingual AI Assistant
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-teal-700">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Sehat Orbit. Built for equitable
            healthcare access.
          </p>
          <p>
            Medical Disclaimer: Sehat Orbit provides navigation &amp; guidance,
            not medical diagnosis or prescriptions.
          </p>
        </div>
      </div>
    </footer>
  );
}
