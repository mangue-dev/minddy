"use client";

import type { ComponentProps } from "react";
import Link from "@/components/app-link";
import { useOptionalAppTabSession } from "@/lib/app-tab-session-context";

/**
 * A link of Home: it opens in the tab that already shows its destination, or
 * in a new one, so Home stays where it is. Without tabs (a phone), it opens in
 * place.
 */
export function HomeLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: string }) {
  const session = useOptionalAppTabSession();
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        if (session?.openBeside(href)) event.preventDefault();
      }}
    />
  );
}
