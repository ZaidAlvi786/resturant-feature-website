"use client";
/** Dropdown built on Radix: keyboard, type-ahead and screen reader support, styled with the restaurant's theme. */
import { Select as Radix } from "radix-ui";
import { useState } from "react";

export interface Option { value: string; label: React.ReactNode }
/** Radix keeps "" for "nothing chosen", so an empty-valued option such as "All" travels under this name. */
const EMPTY = "__all";
const inner = (value: string) => value || EMPTY;

export function Select({ options, value, defaultValue, onValueChange, name, required, disabled, className = "", "aria-label": label }: {
  options: Option[]; value?: string; defaultValue?: string; onValueChange?(value: string): void;
  name?: string; required?: boolean; disabled?: boolean; className?: string; "aria-label"?: string;
}) {
  // The list is portalled out of the themed wrapper unless told otherwise, which would lose its colours.
  const [theme, setTheme] = useState<HTMLElement | null>(null);
  return (
    <Radix.Root value={value === undefined ? undefined : inner(value)} defaultValue={defaultValue === undefined ? undefined : inner(defaultValue)}
      onValueChange={(next) => onValueChange?.(next === EMPTY ? "" : next)} name={name} required={required} disabled={disabled}>
      <Radix.Trigger ref={(el) => setTheme(el?.closest<HTMLElement>(".themed") ?? null)} aria-label={label} className={`field select-trigger ${className}`}>
        <span className="truncate"><Radix.Value placeholder="Choose…" /></span>
        <Radix.Icon className="select-chevron" aria-hidden>▾</Radix.Icon>
      </Radix.Trigger>
      <Radix.Portal container={theme}>
        <Radix.Content position="popper" sideOffset={6} collisionPadding={8} data-lenis-prevent className="select-content">
          <Radix.Viewport className="p-1">
            {options.map((o) => (
              <Radix.Item key={o.value} value={inner(o.value)} className="select-item">
                <Radix.ItemText>{o.label}</Radix.ItemText>
                <Radix.ItemIndicator aria-hidden className="text-accent">✓</Radix.ItemIndicator>
              </Radix.Item>
            ))}
          </Radix.Viewport>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
