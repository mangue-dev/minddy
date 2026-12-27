"use client";

import { cn } from "@/lib/utils";

/** The categories that filter a gallery (workflows, routine examples): plain words, the chosen one on gray. */
export function CategoryPills<T extends string>({ label, value, options, onChange, className }: {
  /** What the pills choose, for a screen reader. */
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-1", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-8 shrink-0 rounded-full px-3 text-sm font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring touch:h-10",
            value === option.value ? "bg-control text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
