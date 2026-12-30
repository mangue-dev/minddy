"use client";

import { useId, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  CircleDotDashedIcon,
  DatabaseIcon,
  File02Icon,
  FolderLibraryIcon,
  MessageMultiple01Icon,
  Target01Icon,
} from "@hugeicons/core-free-icons";
import { AGENTS_ICON, BOARD_ICON, PULL_REQUEST_ICON, ROUTINE_ICON } from "@/components/feature-icons";
import { HomeLink } from "@/components/home/home-link";
import { AppIcon } from "@/components/icon";
import { objectiveColor } from "@/components/objective-icon";
import { PageIconGlyph } from "@/components/page-icon";
import { ProjectOrb } from "@/components/project-orb";
import { GROUP_SURFACE } from "@/components/ui/card";
import { TruncatedText } from "@/components/ui/truncated-text";
import type { HomePlace } from "@/lib/home-places";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import type { PlaceSection } from "@/lib/visited-places";

const SECTION_ICONS = {
  objectives: Target01Icon,
  feedback: MessageMultiple01Icon,
  triage: CircleDotDashedIcon,
  routines: ROUTINE_ICON,
} satisfies Record<PlaceSection, unknown>;

const GLYPH = "size-6 text-muted-foreground";

/**
 * The boards, pages and screens the reader goes back to, as large tiles: two in
 * a row on a phone, under the thumb, three on a wide column.
 */
export function HomePlaces({ places }: { places: readonly HomePlace[] }) {
  const t = useTranslations("Home");
  const headingId = useId();
  if (places.length === 0) return null;
  return (
    <section
      aria-labelledby={headingId}
      data-testid="home-places"
      className="flex flex-col gap-2.5"
    >
      <h2 id={headingId} className="text-sm font-medium text-muted-foreground">{t("placesTitle")}</h2>
      <ul className="grid grid-cols-2 gap-2.5 @md/home:gap-3 @2xl/home:grid-cols-3">
        {places.map((place) => (
          <li key={place.key} className="flex min-w-0 flex-col *:flex-1"><PlaceTile place={place} /></li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Its icon, then what it is called, what it is and in which project. The
 * corners follow a project's orb in the first one: 8px, plus 16px of padding.
 */
function PlaceTile({ place }: { place: HomePlace }) {
  const { icon, title, detail } = usePlaceFace(place);
  return (
    <HomeLink
      {...GROUP_SURFACE}
      href={place.href}
      className="flex min-h-32 min-w-0 flex-col justify-between gap-4 rounded-2xl bg-control p-4 outline-none transition-colors hover:bg-control-hover focus-visible:bg-control-hover active:bg-control-hover @2xl/home:min-h-36"
    >
      <span aria-hidden className="flex h-8 shrink-0 items-center text-2xl leading-none">{icon}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <TruncatedText text={title} className="line-clamp-2 text-sm leading-[1.35] font-medium wrap-break-word @2xl/home:text-base" />
        <span className="truncate text-xs text-muted-foreground @2xl/home:text-sm">{detail}</span>
      </span>
    </HomeLink>
  );
}

function usePlaceFace(place: HomePlace): { icon: ReactNode; title: string; detail: string } {
  const t = useTranslations("Home");
  const tNav = useTranslations("Nav");
  const tLibrary = useTranslations("Library");
  const tField = useTranslations("Field");
  const tPages = useTranslations("Pages");
  const tShared = useTranslations("SharedItems");
  switch (place.kind) {
    case "my_issues":
      return { icon: <AppIcon icon={BOARD_ICON} className={GLYPH} />, title: tNav("myIssues"), detail: tLibrary("allProjects") };
    case "library":
      return { icon: <AppIcon icon={FolderLibraryIcon} className={GLYPH} />, title: tNav("library"), detail: tLibrary("allProjects") };
    case "code_review":
      return { icon: <AppIcon icon={PULL_REQUEST_ICON} className={GLYPH} />, title: tNav("pullRequests"), detail: tLibrary("allProjects") };
    case "agents":
      return { icon: <AppIcon icon={AGENTS_ICON} className={GLYPH} />, title: tNav("agentsPage"), detail: tLibrary("allProjects") };
    case "board":
      return {
        icon: <ProjectOrb seed={projectOrbSeed(place.project)} iconUrl={place.project.icon_url} className="size-8 rounded-[8px]" />,
        title: place.project.name,
        detail: tNav("tickets"),
      };
    case "section":
      return {
        icon: <AppIcon icon={SECTION_ICONS[place.section]} className={GLYPH} />,
        title: tNav(place.section),
        detail: place.project.name,
      };
    case "objective":
      return {
        icon: <AppIcon icon={Target01Icon} className="size-6" style={{ color: objectiveColor(place.objective.color) }} />,
        title: place.objective.name,
        detail: t("placeIn", { kind: tField("objective"), project: place.project.name }),
      };
    case "page":
      return {
        icon: <PageIconGlyph icon={place.page.icon} className="size-7" fallback={<AppIcon icon={place.page.database ? DatabaseIcon : File02Icon} className={GLYPH} />} />,
        title: place.page.title || tPages("untitled"),
        detail: t("placeIn", { kind: place.page.database ? tShared("kindDatabase") : t("page"), project: place.project.name }),
      };
  }
}
