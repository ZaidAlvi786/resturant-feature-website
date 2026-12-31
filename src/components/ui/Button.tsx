/** The one button. Link styled as a button: className={buttonClass("primary")}. */
export type ButtonVariant = "primary" | "ghost" | "plain";
export const buttonClass = (variant: ButtonVariant = "plain", size?: "sm", className = "") =>
  ["btn", variant !== "plain" && `btn-${variant}`, size === "sm" && "btn-sm", className].filter(Boolean).join(" ");

export function Button({ variant, size, className, busy, children, disabled, ...props }:
  React.ComponentProps<"button"> & { variant?: ButtonVariant; size?: "sm"; busy?: boolean }) {
  return (
    <button {...props} disabled={disabled || busy} aria-busy={busy || undefined} className={buttonClass(variant, size, className)}>
      {busy && <span aria-hidden className="spinner" />}
      {children}
    </button>
  );
}
