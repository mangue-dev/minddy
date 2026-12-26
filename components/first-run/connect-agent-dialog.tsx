"use client";

import { useTranslations } from "next-intl";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { MobileSheetContent, MobileSheetScrollArea } from "@/components/ui/mobile-sheet";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { McpConnectPanel } from "@/components/settings/mcp-connect-panel";
import { useMobileLayout } from "@/lib/use-mobile-layout";

/**
 * Connecting a coding agent without going to the settings, from the tour
 * (which never navigates, MIN-907) and from Home: a sheet on a phone, a
 * dialog on a computer.
 */
export function ConnectAgentDialog({ source, open, onOpenChange, onConnected }: {
  /** Where it was opened from, for analytics. */
  source: "onboarding" | "home";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnected: () => void;
}) {
  const t = useTranslations("Onboarding");
  const mobile = useMobileLayout() === true;
  const panel = <McpConnectPanel layout="cards" source={source} onConnected={onConnected} />;

  if (mobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <MobileSheetContent side="bottom" aria-describedby={undefined}>
          {/* A visible title row keeps the sheet's close button off the
              agent list. */}
          <SheetTitle className="flex min-h-11 shrink-0 items-center pr-14 text-lg font-semibold">{t("mcpTitle")}</SheetTitle>
          <MobileSheetScrollArea className="px-1 pb-2">{panel}</MobileSheetScrollArea>
        </MobileSheetContent>
      </Sheet>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogTitle>{t("mcpTitle")}</DialogTitle>
        {panel}
      </DialogContent>
    </Dialog>
  );
}
