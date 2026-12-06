interface CapNestLogoProps {
  size?: 'sm' | 'md' | 'lg'
  light?: boolean
  dark?: boolean
  showTagline?: boolean
  subtitle?: boolean
}

export function CapNestLogo({
  size = 'md',
  light = false,
  dark = false,
  showTagline = false,
  subtitle,
}: CapNestLogoProps) {
  const isLightText = light || dark
  const displaySub = subtitle !== undefined ? subtitle : showTagline
  const boxDim = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10'
  const textClass =
    size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-[22px]'

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${boxDim} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#22C55E] via-[#16A34A] to-[#052E16] shadow-md shadow-[#16A34A]/25 ring-1 ring-[#4ADE80]/40`}
      >
        <svg viewBox="0 0 36 36" fill="none" className="h-6 w-6" aria-hidden="true">
          <path
            d="M18 4L30 10.5V22.5C30 27.8 24.8 31.6 18 33C11.2 31.6 6 27.8 6 22.5V10.5L18 4Z"
            stroke="#FEF08A"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="rgba(5,46,22,0.45)"
          />
          <path
            d="M12.5 21.5L17.8 12.2L23.5 21.5H12.5Z"
            fill="#FACC15"
          />
          <circle cx="18" cy="24.8" r="2" fill="#4ADE80" />
        </svg>
      </div>

      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight ${textClass} ${
            isLightText ? 'text-white' : 'text-[#0A0F0D]'
          }`}
        >
          Cap<span className={isLightText ? 'text-[#4ADE80]' : 'text-[#16A34A]'}>Nest</span>
        </span>
        {displaySub && (
          <span
            className={`mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${
              isLightText ? 'text-[#86EFAC]' : 'text-[#15803D]'
            }`}
          >
            Pakistan Venture &amp; Escrow Syndicate
          </span>
        )}
      </div>
    </div>
  )
}
