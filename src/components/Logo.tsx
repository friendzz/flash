import { useId } from 'react'

/** Logo: squircle violeta + anel de progresso (o "ritmo" do mês) + raio amarelo */
export function Logo({ size = 40 }: { size?: number }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-label="Tem Flash?" role="img">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8B5CFF" />
          <stop offset="1" stopColor="#4B1FD1" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="116" fill={`url(#${id}g)`} />
      <circle cx="256" cy="256" r="150" fill="none" stroke="#fff" strokeOpacity=".18" strokeWidth="36" />
      <circle
        cx="256" cy="256" r="150" fill="none" stroke="#fff" strokeWidth="36" strokeLinecap="round"
        strokeDasharray="707 1000" transform="rotate(-90 256 256)"
      />
      <path d="M286 146 178 282h72l-22 84 108-140h-74z" fill="#FFD23F" stroke="#FFD23F" strokeWidth="14" strokeLinejoin="round" />
    </svg>
  )
}
