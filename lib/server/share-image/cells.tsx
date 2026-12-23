import type { ReactElement } from "react";
import { avatarDataUri } from "@/lib/avatar";
import { AGENT_MARKS } from "./agent-marks";
import { Art, svgDataUri, type ArtName } from "./art";
import type { ShareCopy } from "./copy";
import { fitSize } from "./headline";
import { CELL_WIDTH, type MosaicCell } from "./mosaic";
import { LABEL_TRACKING, labelWidth, Text } from "./text";
import { APP_COLORS, COLORS } from "./theme";

/**
 * What the cells of the mosaic show (MIN-1256). Sizes are the design's; a text
 * that is longer in another language shrinks to its cell instead of being cut.
 */

const STATUS = {
  backlog: { name: "statusBacklog", color: "#a9abb0" },
  inProgress: { name: "issue", color: APP_COLORS.inProgress },
  inReview: { name: "statusInReview", color: APP_COLORS.inReview },
  done: { name: "statusDone", color: APP_COLORS.done },
} as const satisfies Record<string, { name: ArtName; color: string }>;

function Status({ status, size }: { status: keyof typeof STATUS; size: number }) {
  return <Art name={STATUS[status].name} width={size} color={STATUS[status].color} />;
}

/** The app's portrait of a seed. Satori rejects its URL-encoded form, whose metadata is not Latin-1. */
function portrait(seed: string): string {
  const uri = avatarDataUri(seed);
  return svgDataUri(decodeURIComponent(uri.slice(uri.indexOf(",") + 1)));
}

function Avatar({ seed, size, border = 0 }: { seed: string; size: number; border?: number }) {
  return (
    <div
      style={{
        display: "flex", flexShrink: 0, width: size, height: size, borderRadius: size / 2, overflow: "hidden",
        alignItems: "center", justifyContent: "center", background: COLORS.white,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" src={portrait(seed)} width={size - border * 2} height={size - border * 2} style={{ borderRadius: size / 2 }} />
    </div>
  );
}

export const art = (name: ArtName, width: number, color?: string, height?: number): ReactElement =>
  <Art name={name} width={width} height={height} color={color} />;

export const accentIcon = (name: ArtName): ReactElement => art(name, 84, COLORS.white);

/** The board card of an issue, with an agent at work or on its own. */
export function issueCard(copy: ShareCopy, { agent }: { agent: boolean }): MosaicCell {
  const unit = 1.26;
  const px = (value: number) => value * unit;
  const working = copy.app("Assistant", "working");
  return {
    background: COLORS.lavender,
    content: (
      <div
        style={{
          position: "absolute", left: 39, top: 48, width: px(280), display: "flex", flexDirection: "column",
          gap: px(8), padding: `${px(12)}px ${px(18)}px`, borderRadius: px(24), background: COLORS.white,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: px(24) }}>
          <Text size={px(11)} font="text" weight="regular" tracking={0} color={APP_COLORS.muted}>MIN-38</Text>
          <div style={{ display: "flex", alignItems: "center", gap: px(6) }}>
            {agent ? (
              <div
                style={{
                  display: "flex", alignItems: "center", height: px(24), gap: px(5), borderRadius: px(12),
                  padding: `0 ${px(8)}px 0 ${px(3)}px`, background: APP_COLORS.control,
                }}
              >
                <div style={{ display: "flex", alignItems: "center" }}>
                  <Avatar seed="alice" size={px(18)} />
                  <div
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "center", width: px(18), height: px(18),
                      marginLeft: px(-4), borderRadius: px(9), background: COLORS.white,
                    }}
                  >
                    <Art name="claude" width={px(12)} color="#D97757" />
                  </div>
                </div>
                <Text size={px(11)} tracking={0} color={APP_COLORS.muted}>{working}</Text>
              </div>
            ) : null}
            <Avatar seed="alice" size={px(24)} />
          </div>
        </div>
        <Text size={px(14)} weight="semibold" tracking={0} lineHeight={1.375} color={APP_COLORS.foreground}>{copy.text("ticketTitle")}</Text>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: `${px(2)}px 0 ${px(4)}px` }}>
          <Status status="inProgress" size={px(19)} />
          <Art name="priorityMedium" width={px(17)} color={APP_COLORS.inProgress} />
          <div style={{ display: "flex", alignItems: "center", gap: px(4) }}>
            <Art name="effort" width={px(18)} color={APP_COLORS.muted} />
            <Text size={px(14)} tracking={0} color={APP_COLORS.muted}>L</Text>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: px(6) }}>
            <div style={{ display: "flex", width: px(10), height: px(10), borderRadius: px(5), background: "#aa41ff" }} />
            <Text size={px(12)} font="text" weight="regular" tracking={0} color={APP_COLORS.foreground}>{copy.text("ticketCategory")}</Text>
          </div>
        </div>
      </div>
    ),
  };
}

/** A gray pill with an icon, and a duration in lighter text for the setup time. */
export function iconPill(copy: ShareCopy, { icon, color, label, detail, room = CELL_WIDTH.topRight }: {
  icon: ArtName;
  color?: string;
  label: string;
  detail?: string;
  room?: number;
}): ReactElement {
  // The marks of the agents are drawn a little larger than the icons.
  const iconSize = icon in AGENT_MARKS ? 38 : 34;
  const em = labelWidth(copy.display.measure, detail ? label + detail : label, 1);
  const size = fitSize(em, 30, room - 60 - iconSize - (detail ? 28 : 14));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "18px 30px", borderRadius: 40, background: COLORS.pill }}>
      <Art name={icon} width={iconSize} color={color} />
      <Text size={size}>{label}</Text>
      {detail ? <Text size={size} color={COLORS.muted}>{detail}</Text> : null}
    </div>
  );
}

export interface SmallPill { label: string; background?: string; color?: string }

export function smallPills(copy: ShareCopy, pills: SmallPill[], room: number): ReactElement {
  const em = pills.reduce((sum, { label }) => sum + labelWidth(copy.display.measure, label, 1), 0);
  const size = fitSize(em, 30, room - pills.length * 52 - (pills.length - 1) * 14);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      {pills.map(({ label, background = COLORS.white, color }) => (
        <div key={label} style={{ display: "flex", padding: "14px 26px", borderRadius: 40, background }}>
          <Text size={size} color={color}>{label}</Text>
        </div>
      ))}
    </div>
  );
}

/** Three steps of an issue, from top to bottom. */
export function statusColumn(): ReactElement {
  const line = <div style={{ display: "flex", width: 5, height: 34, background: COLORS.line }} />;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <Status status="done" size={46} />
      {line}
      <Status status="inProgress" size={46} />
      {line}
      <Status status="backlog" size={46} />
    </div>
  );
}

export function statusRow(statuses: (keyof typeof STATUS)[], size: number, gap: number): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center", gap }}>
      {statuses.map((status) => <Status key={status} status={status} size={size} />)}
    </div>
  );
}

export function toggle(): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", width: 119, height: 70, padding: 7, borderRadius: 35, background: COLORS.white }}>
      <div style={{ display: "flex", width: 56, height: 56, borderRadius: 28, background: COLORS.accent }} />
    </div>
  );
}

export function people(): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      {["camille", "tom", "noah"].map((seed, index) => (
        <div key={seed} style={{ display: "flex", marginLeft: index ? -25 : 0 }}><Avatar seed={seed} size={78} border={5} /></div>
      ))}
    </div>
  );
}

export function bars(): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
      {[44, 80, 116].map((height) => (
        <div key={height} style={{ display: "flex", width: 34, height, borderRadius: 10, background: COLORS.bars }} />
      ))}
    </div>
  );
}

export function artRow(names: readonly { name: ArtName; color?: string }[], size: number, gap: number): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center", gap }}>
      {names.map(({ name, color }) => <Art key={name} name={name} width={size} color={color} />)}
    </div>
  );
}

/** What blocks an issue and when it is due, as in its panel. */
export function dueRows(copy: ShareCopy): ReactElement {
  const rows = [
    { label: copy.app("Relations", "blocked_by"), icon: STATUS.inProgress.name, chip: "MIN-42", ink: COLORS.ink, iconColor: STATUS.inProgress.color, background: COLORS.white },
    { label: copy.text("due"), icon: "calendar" as const, chip: copy.day(12, 16), ink: COLORS.date, iconColor: COLORS.date, background: COLORS.dateTint },
  ];
  const widths = rows.map(({ label, chip }) =>
    labelWidth(copy.display.measure, label, 27) + labelWidth(copy.display.measure, chip, 26) + 14 + 24 + 25 + 8);
  const unit = Math.min(1, (CELL_WIDTH.bottom - 28) / Math.max(...widths));
  return (
    <div style={{ position: "absolute", left: 36, top: 0, height: 140, display: "flex", flexDirection: "column", justifyContent: "center", gap: 14 }}>
      {rows.map(({ label, icon, chip, ink, iconColor, background }) => (
        <div key={label} style={{ display: "flex", alignItems: "center", gap: 14 * unit }}>
          <Text size={27 * unit} color={COLORS.skyInk}>{label}</Text>
          <div style={{ display: "flex", alignItems: "center", gap: 8 * unit, padding: `${6 * unit}px ${12 * unit}px`, borderRadius: 12, background }}>
            <Art name={icon} width={25 * unit} color={iconColor} />
            <Text size={26 * unit} color={ink}>{chip}</Text>
          </div>
        </div>
      ))}
    </div>
  );
}

const LIST_LEFT = 38;

/** A plan as the agents read it: Markdown tasks. */
export function planText(copy: ShareCopy, lines: string[]): ReactElement {
  const longest = Math.max(...lines.map((line) => copy.mono.measure(line)));
  const size = fitSize(longest, 28, CELL_WIDTH.bottomRight);
  return (
    <div style={{ position: "absolute", left: LIST_LEFT, top: 0, height: 140, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      {lines.map((line) => <Text key={line} size={size} font="mono" weight="regular" tracking={0} lineHeight={39 / size}>{line}</Text>)}
    </div>
  );
}

export function checkList(copy: ShareCopy, lines: string[]): ReactElement {
  const longest = Math.max(...lines.map((line) => labelWidth(copy.display.measure, line, 1, LABEL_TRACKING)));
  const size = fitSize(longest, 29, CELL_WIDTH.bottomRight - 42);
  return (
    <div style={{ position: "absolute", left: LIST_LEFT - 4, top: 0, height: 140, display: "flex", flexDirection: "column", justifyContent: "center", gap: 8 }}>
      {lines.map((line) => (
        <div key={line} style={{ display: "flex", alignItems: "center", gap: 12, height: 30 }}>
          <Art name="check" width={30} color={COLORS.check} />
          <Text size={size}>{line}</Text>
        </div>
      ))}
    </div>
  );
}

/** The app window, cropped by the edge of the canvas. */
export const appWindow = (top: number): ReactElement =>
  <div style={{ position: "absolute", left: 91, top, display: "flex" }}><Art name="window" width={248} height={128} /></div>;
