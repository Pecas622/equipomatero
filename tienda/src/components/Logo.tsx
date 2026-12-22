export function Logo({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 64" className={className} role="img" aria-label="WCOAST">
      <ellipse cx="110" cy="32" rx="106" ry="28" fill="none" stroke="currentColor" strokeWidth="3" />
      <text x="110" y="42" textAnchor="middle" fontFamily="var(--font-archivo), Arial Black, sans-serif" fontWeight="900" fontSize="30" fill="currentColor" textLength="168" lengthAdjust="spacingAndGlyphs" style={{ fontVariationSettings: '"wdth" 112' }}>
        WCOAST
      </text>
    </svg>
  );
}
