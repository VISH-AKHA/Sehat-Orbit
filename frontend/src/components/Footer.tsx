"use client";

import Link from "next/link";
import { Logo } from "./Logo";
import { useApp } from "@/context/AppContext";

export function Footer() {
  const { t, uiLanguage } = useApp();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo showTagline />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
              {uiLanguage === "hi"
                ? "ग्रामीण और शहरी परिवारों को नजदीकी अस्पताल, इलाज का खर्च, मेडिकल रिपोर्ट विश्लेषण और सरकारी स्वास्थ्य योजनाएं समझने में मदद करने वाला AI मंच।"
                : "An AI-powered healthcare access and navigation platform helping rural and urban families discover nearby facilities, understand treatment costs, and unlock government health schemes."}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {uiLanguage === "hi" ? "प्लेटफ़ॉर्म" : "Platform"}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/dashboard" className="hover:text-teal-700">
                  {t("nav.dashboard")}
                </Link>
              </li>
              <li>
                <Link href="/discover" className="hover:text-teal-700">
                  {t("nav.discover")}
                </Link>
              </li>
              <li>
                <Link href="/estimator" className="hover:text-teal-700">
                  {t("nav.estimator")}
                </Link>
              </li>
              <li>
                <Link href="/reports" className="hover:text-teal-700">
                  {t("nav.reports")}
                </Link>
              </li>
              <li>
                <Link href="/schemes" className="hover:text-teal-700">
                  {t("nav.schemes")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {uiLanguage === "hi" ? "शुरू करें" : "Get Started"}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/auth?mode=signup" className="hover:text-teal-700">
                  {t("nav.getStarted")}
                </Link>
              </li>
              <li>
                <Link href="/assistant" className="hover:text-teal-700">
                  {t("nav.assistant")}
                </Link>
              </li>
              <li>
                <Link href="/institution" className="hover:text-teal-700">
                  {uiLanguage === "hi" ? "अस्पताल पोर्टल" : "Institution Portal"}
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-teal-700">
                  {uiLanguage === "hi" ? "एडमिन पोर्टल" : "Admin Portal"}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Sehat Orbit.{" "}
            {uiLanguage === "hi"
              ? "समान स्वास्थ्य पहुंच के लिए निर्मित।"
              : "Built for equitable healthcare access."}
          </p>
          <p>{t("footer.disclaimer")}</p>
        </div>
      </div>
    </footer>
  );
}
