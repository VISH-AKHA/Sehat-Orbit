import Link from "next/link";

interface LogoProps {
  href?: string;
  showTagline?: boolean;
  size?: "sm" | "md";
  theme?: "light" | "dark";
}

export function Logo({
  href = "/",
  showTagline = false,
  size = "md",
  theme = "light",
}: LogoProps) {
  const iconSize = size === "sm" ? "h-9 w-9" : "h-11 w-11";
  const textSize = size === "sm" ? "text-lg" : "text-xl";
  const isDark = theme === "dark";

  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
    >
      <div
        className={`${iconSize} relative flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-500 text-white shadow-sm ring-1 ring-white/20`}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className="h-7 w-7"
          aria-hidden="true"
        >
          {/* Dual orbital arcs representing rural-urban bridge & technology */}
          <path
            d="M14 32a18 18 0 0 1 30.8-12.7"
            stroke="#CCFBF1"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M50 32a18 18 0 0 1-30.8 12.7"
            stroke="#A7F3D0"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Core healthcare cross */}
          <path
            d="M32 20v24M20 32h24"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Guiding orbit node */}
          <circle cx="47" cy="17" r="3.8" fill="#FDE68A" />
        </svg>
      </div>

      <div className="flex flex-col leading-tight">
        <span
          className={`${textSize} font-extrabold tracking-tight ${
            isDark ? "text-white" : "text-slate-900"
          }`}
        >
          SEHAT{" "}
          <span className={isDark ? "text-emerald-300" : "text-teal-700"}>
            ORBIT
          </span>
        </span>
        {showTagline && (
          <span
            className={`text-[11px] font-medium ${
              isDark ? "text-teal-200" : "text-teal-700"
            }`}
          >
            Better Healthcare. Smarter Decisions. For Everyone.
          </span>
        )}
      </div>
    </Link>
  );
}
