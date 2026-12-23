import {
  Add01Icon, AiAutoRotateIcon, Analytics01Icon, ApiIcon, BookOpen01Icon, BotIcon, BubbleChatDelayIcon, Calendar03Icon,
  CheckListIcon, CloudServerIcon, CodeSimpleIcon, CommandLineIcon, Compass01Icon, ComputerIcon, CreditCardIcon,
  DatabaseIcon, Delete02Icon, File01Icon, FilterIcon, Folder01Icon, GitPullRequestIcon, InboxIcon, LockIcon,
  Mail01Icon, MessageMultiple01Icon, Notification01Icon, PlugSocketIcon, Rocket01Icon, ServerStack01Icon,
  Settings01Icon, Share01Icon, Shield01Icon, SparklesIcon, StickyNote02Icon, Target01Icon, Tick02Icon, TriangleIcon,
  Upload01Icon, UserGroupIcon, UserIcon, Wrench01Icon,
} from "@hugeicons/core-free-icons";
import { NUMO_HEAD_PATH } from "@/components/numo-face";
import { MINDDY_LOGO_PATH, MINDDY_LOGO_VIEWBOX } from "@/lib/brand";
import type { ShareHighlightIcon } from "@/lib/documentation-core.mjs";
import { AGENT_MARKS } from "./agent-marks";
import { COLORS } from "./theme";

/**
 * Drawings of the sharing images (MIN-1256).
 *
 * Satori lays out plain elements and images, so each drawing is SVG markup
 * placed as an image, with `currentColor` replaced by the color of its cell.
 * The shapes are the app's own wherever a server module exposes them: the icon
 * set, Numo's head, the logo.
 */

export interface SvgArt {
  viewBox: string;
  body: string;
}

type IconNodes = typeof LockIcon;

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** The icon set describes an icon as a list of SVG elements with React attributes. */
function icon(nodes: IconNodes): SvgArt {
  const body = nodes.map(([tag, attributes]) => {
    const written = Object.entries(attributes)
      .filter(([name]) => name !== "key")
      .map(([name, value]) => `${kebab(name)}="${value}"`);
    return `<${tag} ${written.join(" ")}/>`;
  });
  return { viewBox: "0 0 24 24", body: `<g fill="none">${body.join("")}</g>` };
}

const NUMO_VIEWBOX = "0 0 48 39";
const numoHead = `<path d="${NUMO_HEAD_PATH}" fill="none" stroke="currentColor" stroke-width="4"/>`;
const STATUS_VIEWBOX = "0 0 16 16";
const statusRing = '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/>';
const statusInProgress = `${statusRing}<path d="M8 8L8 4.5A3.5 3.5 0 0 1 8 11.5Z" fill="currentColor"/>`;

/** Icons a pill may carry; the manual names them in `shareHighlights`. */
export const PILL_ICONS: Record<ShareHighlightIcon, SvgArt> = {
  agent: {
    viewBox: NUMO_VIEWBOX,
    body: `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${NUMO_HEAD_PATH}"/><path d="M16 12L20 16L16 20M26 18.5H31.5"/></g>`,
  },
  api: icon(ApiIcon),
  book: icon(BookOpen01Icon),
  chart: icon(Analytics01Icon),
  chat: icon(MessageMultiple01Icon),
  checklist: icon(CheckListIcon),
  cloud: icon(CloudServerIcon),
  code: icon(CodeSimpleIcon),
  compass: icon(Compass01Icon),
  computer: icon(ComputerIcon),
  cycle: icon(AiAutoRotateIcon),
  database: icon(DatabaseIcon),
  file: icon(File01Icon),
  filter: icon(FilterIcon),
  folder: icon(Folder01Icon),
  git: icon(GitPullRequestIcon),
  inbox: icon(InboxIcon),
  issue: { viewBox: STATUS_VIEWBOX, body: statusInProgress },
  lock: icon(LockIcon),
  mail: icon(Mail01Icon),
  model: icon(BotIcon),
  note: icon(StickyNote02Icon),
  notification: icon(Notification01Icon),
  numo: {
    viewBox: NUMO_VIEWBOX,
    body: `<path d="${NUMO_HEAD_PATH}" fill="none" stroke="currentColor" stroke-width="3"/><rect x="16" y="12" width="4" height="6" rx="2" fill="currentColor"/><rect x="27" y="12" width="4" height="6" rx="2" fill="currentColor"/><path d="M20.5 21L20.7519 21.1679C21.5657 21.7105 22.5219 22 23.5 22C24.4946 22 25.4663 21.7014 26.2893 21.143L26.5 21" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,
  },
  objective: icon(Target01Icon),
  plug: icon(PlugSocketIcon),
  rocket: icon(Rocket01Icon),
  routine: icon(BubbleChatDelayIcon),
  server: icon(ServerStack01Icon),
  settings: icon(Settings01Icon),
  share: icon(Share01Icon),
  shield: icon(Shield01Icon),
  team: icon(UserGroupIcon),
  tool: icon(Wrench01Icon),
  trash: icon(Delete02Icon),
  upload: icon(Upload01Icon),
  user: icon(UserIcon),
};

export const ART = {
  ...PILL_ICONS,
  add: icon(Add01Icon),
  calendar: icon(Calendar03Icon),
  card: icon(CreditCardIcon),
  check: icon(Tick02Icon),
  effort: icon(TriangleIcon),
  sparkles: icon(SparklesIcon),
  terminal: icon(CommandLineIcon),
  logo: {
    viewBox: MINDDY_LOGO_VIEWBOX,
    body: `<path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="${MINDDY_LOGO_PATH}"/>`,
  },
  /** Numo, always outlined on these images: never a filled head. */
  numoFace: {
    viewBox: NUMO_VIEWBOX,
    body: `${numoHead}<rect x="16" y="12" width="4" height="6" rx="2" fill="currentColor"/><rect x="27" y="12" width="4" height="6" rx="2" fill="currentColor"/><path d="M20.5 21L20.7519 21.1679C21.5657 21.7105 22.5219 22 23.5 22C24.4946 22 25.4663 21.7014 26.2893 21.143L26.5 21" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,
  },
  /** Numo as the code agent: a prompt for eyes, and no mouth. */
  numoCode: {
    viewBox: NUMO_VIEWBOX,
    body: `${numoHead}<path d="M16 11.5L19.5 15L16 18.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="25" y="17" width="7" height="3" rx="1.5" fill="currentColor"/>`,
  },
  statusBacklog: {
    viewBox: STATUS_VIEWBOX,
    body: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 2"/>',
  },
  statusInReview: {
    viewBox: STATUS_VIEWBOX,
    body: `${statusRing}<path d="M8 8L8 4.5A3.5 3.5 0 1 1 4.67 9.08Z" fill="currentColor"/>`,
  },
  statusDone: {
    viewBox: STATUS_VIEWBOX,
    body: '<circle cx="8" cy="8" r="6.5" fill="currentColor"/><path d="M5 8.2L7 10.2L11 6" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  priorityMedium: {
    viewBox: "0 0 17 17",
    body: `<rect x="1.3" y="10.5" width="3.6" height="5.2" rx="1.8" fill="currentColor"/><rect x="6.7" y="5.9" width="3.6" height="9.8" rx="1.8" fill="currentColor"/><rect x="12.1" y="1.3" width="3.6" height="14.4" rx="1.8" fill="#0a0a0a" fill-opacity=".2"/>`,
  },
  /** The app's download arrow, drawn thicker to hold on its own in a cell. */
  download: {
    viewBox: "0 0 120 120",
    body: '<path d="M60 16V74M34 50L60 76L86 50M20 100H100" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  phone: {
    viewBox: "0 0 120 220",
    body: '<rect x="8" y="8" width="104" height="204" rx="26" fill="none" stroke="currentColor" stroke-width="12"/><rect x="46" y="28" width="28" height="9" rx="4.5" fill="currentColor"/>',
  },
  servers: {
    viewBox: "0 0 300 150",
    body: '<rect width="300" height="66" rx="18" fill="#fff"/><circle cx="34" cy="33" r="9" fill="#1f9d55"/><rect x="60" y="27" width="96" height="12" rx="6" fill="#c9d6e4"/><rect x="236" y="27" width="36" height="12" rx="6" fill="#c9d6e4"/><rect y="78" width="300" height="66" rx="18" fill="#fff"/><circle cx="34" cy="111" r="9" fill="#1f9d55"/><rect x="60" y="105" width="130" height="12" rx="6" fill="#c9d6e4"/><rect x="236" y="105" width="36" height="12" rx="6" fill="#c9d6e4"/>',
  },
  window: {
    viewBox: "0 0 330 170",
    body: '<rect width="330" height="220" rx="22" fill="#fff"/><circle cx="28" cy="26" r="8" fill="#f2695c"/><circle cx="52" cy="26" r="8" fill="#f3bd4f"/><circle cx="76" cy="26" r="8" fill="#5bc466"/><rect x="18" y="52" width="66" height="14" rx="7" fill="#ded5f2"/><rect x="18" y="76" width="50" height="14" rx="7" fill="#eceaf2"/><rect x="18" y="100" width="58" height="14" rx="7" fill="#eceaf2"/><rect x="102" y="52" width="98" height="52" rx="14" fill="#f3f2f7"/><rect x="102" y="114" width="98" height="52" rx="14" fill="#f3f2f7"/><rect x="212" y="52" width="98" height="52" rx="14" fill="#f3f2f7"/>',
  },
  ...AGENT_MARKS,
} as const satisfies Record<string, SvgArt>;

export type ArtName = keyof typeof ART;

export const svgDataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

/** A drawing fitted in a box, at its own proportions. */
export function Art({ name, width, height = width, color = COLORS.ink }: {
  name: ArtName;
  width: number;
  height?: number;
  color?: string;
}) {
  const { viewBox, body } = ART[name];
  const [, , boxWidth, boxHeight] = viewBox.split(" ").map(Number);
  const scale = Math.min(width / boxWidth, height / boxHeight);
  const size = { width: boxWidth * scale, height: boxHeight * scale };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${size.width}" height="${size.height}">${body.replaceAll("currentColor", color)}</svg>`;
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width, height, flexShrink: 0 }}>
      {/* Satori draws this element into the PNG; no browser ever loads it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" src={svgDataUri(svg)} width={size.width} height={size.height} />
    </div>
  );
}
