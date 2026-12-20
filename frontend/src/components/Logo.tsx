import Link from "next/link";

interface LogoProps {
  href?: string;
  showTagline?: boolean;
  size?: "sm" | "md";
}

export function Logo({
  href = "/",
  showTagline = false,
  size = "md",
}: LogoProps) {
  const iconSize = size === "sm" ? "h-9 w-9" : "h-10 w-10";
  const textSize = size === "sm" ? "text-lg" : "text-xl";

  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-xl"
    >
      <div
        className={`${iconSize} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-500 text-white shadow-sm transition-transform duration-200 group-hover:scale-105`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <circle
            cx="16"
            cy="16"
            r="11"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeDasharray="4 3"
            opacity="0.75"
          />
          <path
            d="M16 9.5v13M9.5 16h13"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="25" cy="9" r="2.2" fill="#A7F3D0" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span
          className={`${textSize} font-extrabold tracking-tight text-slate-900`}
        >
          SEHAT <span className="text-teal-700">ORBIT</span>
        </span>
        {showTagline && (
          <span className="text-[11px] font-medium text-teal-700">
            Better Healthcare. Smarter Decisions. For Everyone.
          </span>
        )}
      </div>
    </Link>
  );
}
