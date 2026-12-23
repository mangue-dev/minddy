import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** A list whose rows are separated by hairlines, with one above and one below. */
export function HairlineList({ className, ...props }: ComponentProps<"ul">) {
  return <ul className={cn("divide-y divide-border border-y border-border", className)} {...props} />;
}
