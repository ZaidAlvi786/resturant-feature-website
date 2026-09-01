/** The brand's loading screen: a ring drawing around the name, with a bar filling underneath. */
export function Loader({ name, className = "" }: { name: string; className?: string }) {
  return (
    <div className={`loader ${className}`} aria-hidden>
      <svg viewBox="0 0 100 100" className="h-24 w-24">
        <circle cx="50" cy="50" r="44" fill="none" stroke="var(--line)" strokeWidth="4" />
