import { ViewTransition } from "react";

/** Remounts on every navigation, so the old page animates out and the new one lands. Styles are in globals.css. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-land" exit="page-leave" default="none">
      <div className="page-in">{children}</div>
    </ViewTransition>
  );
}
