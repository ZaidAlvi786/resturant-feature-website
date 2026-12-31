"use client";
/** Checkboxes, radio buttons and the quantity stepper. */
import { Checkbox as RadixCheckbox, RadioGroup as RadixRadio } from "radix-ui";
import { Button } from "./Button";

export function Checkbox({ className = "", ...props }: React.ComponentProps<typeof RadixCheckbox.Root>) {
  return (
    <RadixCheckbox.Root {...props} className={`check ${className}`}>
      <RadixCheckbox.Indicator className="check-mark" aria-hidden>✓</RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );
}
export const RadioGroup = RadixRadio.Root;
export function Radio({ className = "", ...props }: React.ComponentProps<typeof RadixRadio.Item>) {
  return (
    <RadixRadio.Item {...props} className={`check check-radio ${className}`}>
      <RadixRadio.Indicator className="check-dot" />
    </RadixRadio.Item>
  );
}

export function Stepper({ value, onChange, min = 0, max = 50, label }: { value: number; onChange(value: number): void; min?: number; max?: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <Button type="button" variant="ghost" size="sm" aria-label={`One less ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</Button>
      <span key={value} aria-live="polite" className="tick w-6 text-center text-sm font-semibold">{value}</span>
      <Button type="button" variant="ghost" size="sm" aria-label={`One more ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</Button>
    </div>
  );
}
