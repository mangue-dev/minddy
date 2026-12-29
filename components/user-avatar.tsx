import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { avatarDataUri } from "@/lib/avatar";
import { avatarImageUrl, uploadedAvatarUrl } from "@/lib/avatar-source";
import { RemoteAvatarImage } from "@/components/remote-avatar-image";
import { AppTooltip } from "@/components/ui/app-tooltip";

/**
 * Circular user avatar: a Lorelei portrait generated from `seed`, or the
 * imported account image encoded in that shared avatar source.
 * Size comes from `className` (e.g. "size-6").
 *
 * `url` remains available for external identities such as GitHub/GitLab
 * authors. Imported Minddy images travel through `seed` so the existing member,
 * inbox, mention, public-share, and activity payloads all resolve one source.
 *
 * A missing `seed` renders a neutral disc rather than a portrait: the seed is
 * fetched (`useMyAvatarSource`), and drawing one from a fallback value would flash
 * the WRONG face for a frame before the real one lands.
 *
 * An image that fails to load shows the same disc, or the portrait drawn from
 * `seed` for an external identity, until it can be loaded again.
 *
 * The portrait is an `<img>` rather than inline SVG, and that is not a
 * preference: every DiceBear SVG carries the same fixed `viewboxMask` id, so two
 * of them in one document would share the first one's mask. An image is its own
 * document.
 */
export function UserAvatar({
  url,
  seed,
  className,
  title,
  alt = title ?? "",
  shape = "circle",
}: {
  url?: string | null;
  seed: string | null | undefined;
  className?: string;
  title?: string;
  /** The text alternative. Defaults to `title`; pass `""` when the name is
      already written beside the avatar. */
  alt?: string;
  shape?: "circle" | "rounded";
}) {
  const imageUrl = avatarImageUrl(url);
  if (!imageUrl && !seed) return <AvatarDisc alt="" className={className} />;
  const face = {
    // A titled avatar stands for its person (a card's assignee, a lead):
    // the name is its text alternative, not only a hover tooltip (WCAG
    // 1.1.1).
    alt,
    className: cn(shape === "rounded" ? "rounded-[6px]" : "rounded-full", className),
  };
  const avatar = imageUrl ? (
    <RemoteAvatarImage
      {...face}
      src={imageUrl}
      className={cn("shrink-0 object-cover", face.className)}
      fallback={<AccountPortrait {...face} seed={seed} />}
    />
  ) : (
    <AccountPortrait {...face} seed={seed} />
  );
  return title ? <AppTooltip label={title}>{avatar}</AppTooltip> : avatar;
}

/** The portrait a `seed` names: its imported image, else its drawing. */
function AccountPortrait({
  seed,
  alt,
  className,
  ...props
}: Omit<ComponentProps<"img">, "src"> & { seed: string | null | undefined; alt: string }) {
  const importedUrl = uploadedAvatarUrl(seed);
  if (importedUrl) {
    return (
      <RemoteAvatarImage
        {...props}
        src={importedUrl}
        alt={alt}
        className={cn("shrink-0 object-cover", className)}
        fallback={<AvatarDisc alt={alt} className={className} />}
      />
    );
  }
  if (!seed) return <AvatarDisc {...props} alt={alt} className={className} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      src={avatarDataUri(seed)}
      alt={alt}
      className={cn("shrink-0 object-cover", className)}
    />
  );
}

/** Stands in for a portrait that is not known yet or cannot be loaded. */
function AvatarDisc({
  alt,
  className,
  ...props
}: ComponentProps<"span"> & { alt: string }) {
  return (
    <span
      {...props}
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
      className={cn("block shrink-0 rounded-full bg-muted", className)}
    />
  );
}
