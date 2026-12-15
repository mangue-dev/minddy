"use client";

import { motion, useReducedMotion, type Transition } from "framer-motion";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Shown once on the return from Stripe Checkout (MIN-1039): the Cloud
 * subscription is active. The text arrives with the dialog; only the mark
 * moves, in the manner of payment confirmations: a ring draws itself, fills,
 * and a check strokes through it. No confetti and no bounce, under a second.
 * With reduced motion the mark is simply there.
 */

const EASE = [0.22, 1, 0.36, 1] as const;
const RING: Transition = { duration: 0.45, ease: EASE };
const FILL: Transition = { duration: 0.2, delay: 0.38, ease: "easeOut" };
const CHECK: Transition = { duration: 0.3, delay: 0.5, ease: EASE };

export function CheckoutSuccessDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Billing");
  const tCommon = useTranslations("Common");
  const reduce = useReducedMotion();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        // Centred like every dialog (MIN-1155); the drawn check stands where
        // the others carry their icon.
        className="justify-items-center gap-5 text-center"
      >
        <SuccessMark reduce={!!reduce} />
        <div className="space-y-2">
          <DialogTitle className="font-display text-xl font-semibold tracking-tight">
            {t("checkoutSuccessTitle")}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            {t("checkoutSuccessDescription")}
          </DialogDescription>
        </div>
        <Button className="w-full" onClick={() => onOpenChange(false)}>
          {tCommon("continue")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/** The ring, its fill and the check, drawn in sequence. */
function SuccessMark({ reduce }: { reduce: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 56 56" className="size-14 -rotate-90 overflow-visible">
      <motion.circle
        cx="28"
        cy="28"
        r="26"
        className="fill-primary"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={FILL}
      />
      <motion.circle
        cx="28"
        cy="28"
        r="26"
        fill="none"
        className="stroke-primary"
        strokeWidth={2}
        strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={RING}
      />
      <motion.path
        d="M17 28.5l7 7L39 21"
        transform="rotate(90 28 28)"
        fill="none"
        className="stroke-primary-foreground"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={CHECK}
      />
    </svg>
  );
}
