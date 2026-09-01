/** The brand's loading screen: a ring drawing around the name, with a bar filling underneath. */
export function Loader({ name, className = "" }: { name: string; className?: string }) {
  return (
    <div className={`loader ${className}`} aria-hidden>
