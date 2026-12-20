export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-teal-100/70 via-emerald-50/70 to-sky-100/60 blur-2xl" />
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-teal-900/5">
        <svg
          viewBox="0 0 420 300"
          fill="none"
          className="w-full"
          role="img"
          aria-label="Sehat Orbit connecting rural and urban healthcare services"
        >
          <rect width="420" height="300" rx="20" fill="#F8FAFC" />

          {/* Orbital rings */}
          <circle
            cx="210"
            cy="150"
            r="105"
            stroke="#CCFBF1"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <circle cx="210" cy="150" r="68" stroke="#99F6E4" strokeWidth="1.5" />

          {/* Center Sehat Orbit Hub */}
          <circle cx="210" cy="150" r="36" fill="#0F766E" />
          <path
            d="M210 135v30M195 150h30"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Top Left: Rural PHC / Ayushman Arogya Mandir */}
          <g>
            <rect
              x="24"
              y="32"
              width="126"
              height="56"
              rx="14"
              fill="#FFFFFF"
              stroke="#E2E8F0"
            />
            <circle cx="48" cy="60" r="12" fill="#D1FAE5" />
            <path
              d="M48 54v12M42 60h12"
              stroke="#059669"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <text
              x="68"
              y="56"
              fill="#0F172A"
              fontSize="11"
              fontWeight="700"
            >
              Rural PHC
            </text>
            <text x="68" y="72" fill="#64748B" fontSize="9.5">
              AAM &amp; Primary Care
            </text>
          </g>

          {/* Top Right: Urban Tertiary Hospital */}
          <g>
            <rect
              x="270"
              y="32"
              width="126"
              height="56"
              rx="14"
              fill="#FFFFFF"
              stroke="#E2E8F0"
            />
            <circle cx="294" cy="60" r="12" fill="#E0F2FE" />
            <rect
              x="288"
              y="54"
              width="12"
              height="12"
              rx="2"
              stroke="#0284C7"
              strokeWidth="1.8"
            />
            <text
              x="314"
              y="56"
              fill="#0F172A"
              fontSize="11"
              fontWeight="700"
            >
              Urban Hospital
            </text>
            <text x="314" y="72" fill="#64748B" fontSize="9.5">
              Specialist Referral
            </text>
          </g>

          {/* Bottom Left: Transparent Cost & Schemes */}
          <g>
            <rect
              x="24"
              y="212"
              width="134"
              height="56"
              rx="14"
              fill="#FFFFFF"
              stroke="#E2E8F0"
            />
            <circle cx="48" cy="240" r="12" fill="#FEF3C7" />
            <text
              x="44"
              y="244"
              fill="#D97706"
              fontSize="12"
              fontWeight="800"
            >
              ₹
            </text>
            <text
              x="68"
              y="236"
              fill="#0F172A"
              fontSize="11"
              fontWeight="700"
            >
              Cost &amp; PM-JAY
            </text>
            <text x="68" y="252" fill="#64748B" fontSize="9.5">
              Transparent Estimates
            </text>
          </g>

          {/* Bottom Right: Bilingual AI Assistant */}
          <g>
            <rect
              x="262"
              y="212"
              width="134"
              height="56"
              rx="14"
              fill="#FFFFFF"
              stroke="#E2E8F0"
            />
            <circle cx="286" cy="240" r="12" fill="#FFE4E6" />
            <circle cx="286" cy="240" r="4" fill="#E11D48" />
            <text
              x="306"
              y="236"
              fill="#0F172A"
              fontSize="11"
              fontWeight="700"
            >
              AI Sahayak
            </text>
            <text x="306" y="252" fill="#64748B" fontSize="9.5">
              Hindi • EN • Voice
            </text>
          </g>

          {/* Connecting lines */}
          <path
            d="M150 75 L182 122 M270 75 L238 122 M158 225 L184 178 M262 225 L236 178"
            stroke="#14B8A6"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="4 4"
          />
        </svg>

        <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-xs">
          <span className="font-semibold text-slate-700">
            Rural-to-Urban Care Bridge
          </span>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
            Bilingual &amp; Verified
          </span>
        </div>
      </div>
    </div>
  );
}
