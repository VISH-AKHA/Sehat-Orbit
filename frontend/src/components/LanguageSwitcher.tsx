"use client";

import { Languages } from "lucide-react";
import { useApp } from "@/context/AppContext";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { uiLanguage, setUiLanguage } = useApp();

  return (
    <div
      role="group"
      aria-label="Website language selector"
      className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-bold"
    >
      {!compact && (
        <Languages className="ml-2 mr-1 h-3.5 w-3.5 text-teal-700" />
      )}
      <button
        type="button"
        onClick={() => setUiLanguage("en")}
        className={`rounded-lg px-2.5 py-1 transition-colors ${
          uiLanguage === "en"
            ? "bg-white text-teal-800 shadow-sm"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setUiLanguage("hi")}
        className={`rounded-lg px-2.5 py-1 transition-colors ${
          uiLanguage === "hi"
            ? "bg-white text-teal-800 shadow-sm"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        हिन्दी
      </button>
    </div>
  );
}
