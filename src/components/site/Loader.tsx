/** The brand's loading screen: a ring drawing around the name, with a bar filling underneath. */
export function Loader({ name, className = "" }: { name: string; className?: string }) {
  return (
    <div className={`loader ${className}`} aria-hidden>
      <svg viewBox="0 0 100 100" className="h-24 w-24">
        <circle cx="50" cy="50" r="44" fill="none" stroke="var(--line)" strokeWidth="4" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray="28 72" className="loader-ring" />
        <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="font-display" fontSize="34" fontWeight="600" fill="var(--ink)">{name.charAt(0)}</text>
      </svg>
      <p className="h-display mt-4 text-2xl">{name}</p>
      <div className="mt-4 h-1 w-40 overflow-hidden rounded-full bg-line"><div className="loader-fill h-full bg-accent" /></div>
    </div>
  );
}
