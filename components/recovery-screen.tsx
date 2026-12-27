import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The page shown in place of one that cannot be: what happened, what to do,
 * then whatever helps report it. `pane` fills the app's content pane and
 * leaves the navigation around it usable; `screen` takes the window.
 */
export function RecoveryScreen({
  title,
  description,
  actions,
  children,
  placement,
}: {
  title: string;
  description: string;
  actions: ReactNode;
  children?: ReactNode;
  placement: "pane" | "screen";
}) {
  const Root = placement === "screen" ? "main" : "div";
  return (
    <Root
      className={cn(
        "flex overflow-y-auto bg-background px-5",
        placement === "screen" ? "min-h-dvh py-16" : "h-full pt-12 pb-[calc(var(--mobile-nav-clearance)+3rem)]",
      )}
    >
      {/* `m-auto` rather than centering: a tall report scrolls from its top. */}
      <div className="m-auto flex w-full max-w-[520px] flex-col items-start gap-6">
        <div role="alert" className="flex w-full flex-col gap-2">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance">{title}</h1>
          <p className="text-[15px] leading-normal text-pretty text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 app-mobile:w-full app-mobile:flex-col app-mobile:items-stretch">
          {actions}
        </div>
        {children}
      </div>
    </Root>
  );
}
