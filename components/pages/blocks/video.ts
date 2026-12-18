import { Node } from "@tiptap/core";
import { Video01Icon } from "@hugeicons/core-free-icons";
import { normalizePageFileSrc, PLAYABLE_VIDEO_TYPES } from "@/lib/page-files";
import { isVideoLink, VIDEO_LINK_TITLE } from "@/lib/video-link";
import {
  escapeHtmlAttribute,
  markdownLinkDestination,
} from "@/components/pages/blocks/escape";
import type { PageFilePickStorage } from "@/components/pages/blocks/image";
import type {
  MarkdownNode,
  MarkdownState,
  PageBlock,
} from "@/components/pages/blocks/types";

/**
 * The VIDEO block (MIN-1209): a stored video that plays in the text, with the
 * browser's own controls and never on its own.
 *
 * Its Markdown is a link that says what it is, alone on its line (the rule
 * lives in lib/video-link.ts):
 *
 *     [demo.mov](/api/attachments/file?path=… "video")
 *
 * Not an image line: a reader or an agent would take `![…](…)` for a picture,
 * and any other Markdown renderer would draw a broken one. A link degrades to
 * what it is everywhere else, the file to open, and the `"video"` title is
 * plain CommonMark that only minddy reads as a player.
 *
 * Like the image block, `src` is the address of the route that reads the file
 * (lib/page-files.ts), and `uploadId` only lives while the bytes are sent.
 */

/** The `accept` of the file picker the “/” entry opens. */
export const VIDEO_ACCEPT = PLAYABLE_VIDEO_TYPES.join(",");

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    pageVideo: {
      /** Place a video block. Without `src`, it is a location waiting for
          its upload (`uploadId`). */
      insertPageVideo: (attrs: {
        src?: string | null;
        name?: string | null;
        uploadId?: string | null;
      }) => ReturnType;
    };
  }
  interface Storage {
    pageVideo: PageFilePickStorage;
  }
}

export const PageVideo = Node.create({
  name: "pageVideo",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      // Normalized on the way in, like the image and file blocks: a copied
      // block comes back with an absolute address (see lib/page-files.ts).
      src: {
        default: null,
        parseHTML: (element) => normalizePageFileSrc(element.getAttribute("data-src")),
        renderHTML: (attributes) =>
          attributes.src ? { "data-src": attributes.src as string } : {},
      },
      // The file name, shown when the browser cannot play the video and read
      // by assistive technology as the player's name.
      name: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-name"),
        renderHTML: (attributes) =>
          attributes.name ? { "data-name": attributes.name as string } : {},
      },
      uploadId: { default: null, rendered: false },
    };
  },

  parseHTML() {
    // A `div`, for the reason blocks/file.ts gives.
    return [{ tag: 'div[data-type="pageVideo"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", { ...HTMLAttributes, "data-type": "pageVideo" }];
  },

  addStorage() {
    return { pick: null };
  },

  addCommands() {
    return {
      insertPageVideo:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: "pageVideo", attrs }),
    };
  },
});

export const videoBlock: PageBlock = {
  id: "video",
  nodeName: "pageVideo",
  extensions: [PageVideo],
  icon: Video01Icon,
  labelKey: "blockVideo",
  needsUploads: "media",
  slash: {
    group: "advanced",
    order: 6.5,
    keywords: [
      "video",
      "vidéo",
      "movie",
      "film",
      "recording",
      "enregistrement",
      "screencast",
      "mp4",
      "mov",
    ],
  },
  turnInto: false,
  insert: (editor, range) => {
    editor.chain().focus().deleteRange(range).run();
    editor.storage.pageVideo?.pick?.(VIDEO_ACCEPT);
  },
  isActive: (editor) => editor.isActive("pageVideo"),
  markdown: {
    sample: `[demo.mp4](/api/projects/00000000-0000-4000-8000-000000000000/pages/files/33333333-3333-4333-8333-333333333333 "${VIDEO_LINK_TITLE}")`,
    toMarkdown: (state: MarkdownState, node: MarkdownNode) => {
      // Escaped, and refused with its protocol, like the file block (MIN-350).
      const src = markdownLinkDestination(node.attrs.src);
      if (!src) return;
      const name =
        (typeof node.attrs.name === "string" && node.attrs.name.trim()) || VIDEO_LINK_TITLE;
      state.write(`[${state.esc(name)}](${src} "${VIDEO_LINK_TITLE}")`);
      state.closeBlock(node);
    },
    fromMarkdown: (markdownit) => videoMarkdownIt(markdownit as MarkdownIt),
  },
};

/* ── The markdown-it rule (reading direction) ─────────────────────────────── */

// Same minimal markdown-it shapes as blocks/file.ts.
interface MdToken {
  type: string;
  content: string;
  block: boolean;
  children?: MdToken[] | null;
  attrGet?(name: string): string | null;
}
interface MdCoreState {
  tokens: MdToken[];
  Token: new (type: string, tag: string, nesting: number) => MdToken;
}
interface MarkdownIt {
  core: {
    ruler: {
      after(after: string, name: string, fn: (state: MdCoreState) => void): void;
    };
  };
}

/**
 * A paragraph that ONLY holds a video link becomes the HTML the node reads,
 * through an `html_block` like the file block. The file rule leaves these
 * links alone, so the two never compete for a line.
 */
function videoMarkdownIt(md: MarkdownIt): void {
  md.core.ruler.after("inline", "minddy-page-video", (state) => {
    const tokens = state.tokens;
    for (let i = tokens.length - 2; i >= 1; i--) {
      if (
        tokens[i].type !== "inline" ||
        tokens[i - 1].type !== "paragraph_open" ||
        tokens[i + 1].type !== "paragraph_close"
      ) {
        continue;
      }
      const children = tokens[i].children;
      if (!children || children.length !== 3) continue;
      const [open, text, close] = children;
      if (open.type !== "link_open" || text.type !== "text" || close.type !== "link_close") {
        continue;
      }
      const href = open.attrGet?.("href") ?? null;
      if (!isVideoLink(href, open.attrGet?.("title"))) continue;

      const token = new state.Token("html_block", "", 0);
      token.content =
        `<div data-type="pageVideo" data-src="${escapeHtmlAttribute(href as string)}" ` +
        `data-name="${escapeHtmlAttribute(text.content)}"></div>\n`;
      token.block = true;
      tokens.splice(i - 1, 3, token);
    }
  });
}
