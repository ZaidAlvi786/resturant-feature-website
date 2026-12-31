/** Labelled form controls. */
export function Field({ label, children, className = "" }: { label: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>;
}
export const Input = ({ className = "", ...props }: React.ComponentProps<"input">) => <input {...props} className={`field ${className}`} />;
export const TextArea = ({ className = "", ...props }: React.ComponentProps<"textarea">) => <textarea {...props} className={`field ${className}`} />;
