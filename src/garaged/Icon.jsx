// The app's own icons (garaged/web/src/components/Icon.tsx).
const paths = {
  closed: 'M3 21V10l9-6 9 6v11M7 21v-8h10v8M7 17h10',
  open: 'M3 21V10l9-6 9 6v11M7 21v-8M17 21v-8M7 13h10v2H7z',
  partial: 'M3 21V10l9-6 9 6v11M7 21v-8M17 21v-8M7 13h10v4H7z',
  up: 'M12 19V5M5 12l7-7 7 7',
  down: 'M12 5v14M19 12l-7 7-7-7',
  stop: 'M7 7h10v10H7z',
  power: 'M12 3v8M17.66 6.34a8 8 0 1 1-11.32 0',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  check: 'M20 6 9 17l-5-5',
}

export function Icon({ name, size = 24, width = 2 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

export function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" rx="24" fill="#121821" />
      <path d="M18 80V42L50 20l32 22v38" fill="none" stroke="#2DD4BF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      {[48, 59, 70].map((y) => (
        <rect key={y} x="30" y={y} width="40" height="8" rx="2" fill="#2DD4BF" />
      ))}
    </svg>
  )
}
