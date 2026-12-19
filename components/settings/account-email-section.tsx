"use client";

import {useEffect, useState} from "react";
import {useTranslations} from "next-intl";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

import {useAuth} from "@/lib/auth-context";
import {useRuntimeConfig} from "@/lib/runtime-config-provider";
import {SettingsGroup, SettingsRow} from "@/components/settings/settings-ui";
import {SETTINGS_SECTIONS} from "@/lib/settings-sections";
import {
  PRODUCT_EMAIL_CATEGORIES,
  PRODUCT_EMAIL_CATEGORY_META_KEYS,
  resolveProductEmailPrefs,
} from "@/lib/product-email-prefs";
import type {ProductEmailCategory, ProductEmailPrefs} from "@/lib/product-email-prefs";

/**
 * Account → Notifications → Email (MIN-1217): which product emails the
 * account gets. Same pattern as the Inbox switches next to it: auth
 * user_metadata, optimistic state, revert and toast on failure. The
 * unsubscribe link of each email turns the same switch off.
 *
 * Absent where the instance sends no product email: switches that decide
 * nothing would only mislead.
 */
export function AccountEmailSection() {
  const t = useTranslations("EmailSettings");
  const { productEmailEnabled } = useRuntimeConfig();
  const { user, updateUserMetadata, refreshUser } = useAuth();

  const [prefs, setPrefs] = useState<ProductEmailPrefs>(
    resolveProductEmailPrefs(user?.user_metadata)
  );
  useEffect(() => {
    setPrefs(resolveProductEmailPrefs(user?.user_metadata));
  }, [user]);
  // An unsubscribe link turns a switch off outside the app, and the session
  // keeps its own copy of the metadata until its token refreshes. Read the
  // account afresh once, so the switches show the current choice and the
  // next metadata write merges onto it instead of restoring the old value.
  useEffect(() => {
    if (productEmailEnabled) void refreshUser();
  }, [productEmailEnabled, refreshUser]);

  if (!productEmailEnabled) return null;

  const save = async (category: ProductEmailCategory, value: boolean) => {
    if (!user) return;
    const prev = prefs;
    setPrefs({ ...prefs, [category]: value }); // optimistic — revert on failure
    try {
      await updateUserMetadata({
        [PRODUCT_EMAIL_CATEGORY_META_KEYS[category]]: value,
      });
    } catch (e) {
      setPrefs(prev);
      toast.error((e as Error).message);
    }
  };

  return (
    <SettingsGroup anchor={SETTINGS_SECTIONS.accountEmail} title={t("title")}>
      {PRODUCT_EMAIL_CATEGORIES.map((category) => (
        <SettingsRow
          key={category}
          htmlFor={`email-${category}`}
          label={t(`${category}Label`)}
          hint={t(`${category}Desc`)}
          control={
            <Switch
              id={`email-${category}`}
              checked={prefs[category]}
              onCheckedChange={(v) => void save(category, v)}
              disabled={!user}
            />
          }
        />
      ))}
    </SettingsGroup>
  );
}
