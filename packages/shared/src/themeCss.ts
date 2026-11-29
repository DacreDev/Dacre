import { DEFAULT_CLIENT_SETTINGS } from "@dacre/contracts";

import { THEME_COLOR_ROLES } from "./themePalettes.ts";

const FETCHES_BY_STRING = /image-set\(|\bsrc\(/i;
// Only CSS whitespace may come first. \s also matches U+00A0, which makes the address relative.
const URL_NOT_LOCAL = /url\((?![ \t\n\f\r]*["']?(?:data:|#))/i;
// Read tokens left to right, as CSS does: a url( or /* inside a string loads nothing, and a quote
// in an unquoted url( or after a backslash is not a string. A quoted url() that is not data: or #id
// keeps `url(` for the check.
const ESCAPE = String.raw`\\(?:(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{1,5}(?![0-9a-fA-F]))(?:\r\n|[\n\r\f])?|\r\n|[^0-9a-fA-F])`;
const STRING = String.raw`"(?:${ESCAPE}|[^"\\\n\r\f])*"|'(?:${ESCAPE}|[^'\\\n\r\f])*'`;
const URL_OR_STRING = String.raw`url\((?![ \t\n\f\r]*["'])([^)]*)|url\([ \t\n\f\r]*(${STRING})|${STRING}|${ESCAPE}`;
const CSS_TOKENS = new RegExp(String.raw`\/\*[\s\S]*?\*\/|${URL_OR_STRING}`, "gi");

/**
 * The code with its strings and comments removed, keeping `url(` where a quoted url() can load a
 * file. A declaration value keeps a comment that holds an escape. In a stylesheet an unquoted url()
 * is judged by its address too.
 */
function withoutStrings(code: string, stylesheet: boolean): string {
  return code.replace(CSS_TOKENS, (token, address?: string, urlString?: string) => {
    const url = stylesheet ? (address ?? urlString) : urlString;
    if (url !== undefined) {
      return /^[ \t\n\f\r]*["']?(?:data:|#)/i.test(url) ? "" : "url(";
    }
    if (token.startsWith("/*")) {
      if (stylesheet) return "";
      return token.includes("\\") ? token : " ";
    }
    return /^["']/.test(token) ? "" : token;
  });
}

function fetchesOutsideStrings(code: string): boolean {
  return FETCHES_BY_STRING.test(code) || URL_NOT_LOCAL.test(code);
}

/**
 * Whether one declaration value can load a remote file. Clients drop those declarations.
 * Values with var() can keep escapes that spell `var` or `url`. Refuse escapes that survive
 * removing plain strings and local quoted url() values.
 */
export function themeCssValueFetches(value: string): boolean {
  const code = withoutStrings(value, false);
  return code.includes("\\") || fetchesOutsideStrings(code);
}

const WHITESPACE = String.raw`[ \t\n\f\r]`;
const NAME_ESCAPE = String.raw`\\(?:[0-9a-fA-F]{1,6}(?:\r\n|${WHITESPACE})?|[^\n\r\f0-9a-fA-F])`;
const NAME = String.raw`(?:${NAME_ESCAPE}|[-\w\u0080-\uffff])+`;
const BLOCK_TOKENS = new RegExp(
  String.raw`\/\*[\s\S]*?(?:\*\/|$)|${STRING}|(${NAME})(\()?|[()[\]{};]`,
  "g",
);
// An unquoted url() is one token: quotes, comments and brackets inside it are part of the address.
const UNQUOTED_URL = new RegExp(String.raw`(?!${WHITESPACE}*["'])(?:${NAME_ESCAPE}|[^)])*\)?`, "y");
const NAME_ESCAPES = new RegExp(
  String.raw`\\(?:([0-9a-fA-F]{1,6})(?:\r\n|${WHITESPACE})?|([^]))`,
  "g",
);
const CLOSERS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };

const isUrlFunction = (name: string) =>
  name
    .replace(NAME_ESCAPES, (_, hex?: string, char?: string) =>
      hex ? String.fromCodePoint(Math.min(Number.parseInt(hex, 16), 0x10ffff)) : (char ?? ""),
    )
    .toLowerCase() === "url";

/**
 * The CSS without the declarations that `drop` refuses, asked only for text that could load a
 * remote file. A browser hides a var() shorthand's text once a later declaration overrides one of
 * its longhands, so only the source has it. Brackets are tracked as the CSS parser does; an unsure
 * split is left out, so one candidate can hold several declarations or rules.
 */
export function themeCssWithoutDeclarations(
  css: string,
  drop: (candidate: string) => boolean,
): string {
  let kept = "";
  const open: string[] = [];
  let start = 0;
  const cut = (end: number) => {
    const text = css.slice(start, end);
    const candidate = text.includes("\\") || fetchesOutsideStrings(text);
    kept += (candidate && drop(text) ? "" : text) + css.slice(end, end + 1);
    start = end + 1;
  };
  BLOCK_TOKENS.lastIndex = 0;
  for (let match = BLOCK_TOKENS.exec(css); match; match = BLOCK_TOKENS.exec(css)) {
    const [token, name, paren] = match;
    if (name !== undefined) {
      if (!paren) continue;
      UNQUOTED_URL.lastIndex = BLOCK_TOKENS.lastIndex;
      const url = isUrlFunction(name) && UNQUOTED_URL.test(css);
      if (url) BLOCK_TOKENS.lastIndex = UNQUOTED_URL.lastIndex;
      else open.push(")");
    } else if (token in CLOSERS && (token !== "{" || open.length > 0)) {
      open.push(CLOSERS[token] ?? "");
    } else if (token === open.at(-1)) {
      open.pop();
    } else if (open.length === 0 && (token === ";" || token === "{" || token === "}")) {
      cut(match.index);
    }
  }
  cut(css.length);
  return kept;
}

/** A text check for early feedback. CSS escapes can dodge it; the client check is the guard. */
export function themeCssLoadsRemoteFiles(css: string): boolean {
  const code = withoutStrings(css, true);
  return /@import/i.test(code) || fetchesOutsideStrings(code);
}

/**
 * Selectors that theme CSS may rely on. Other class names are Tailwind utilities and change
 * between releases. themeCss.test.ts in apps/web fails when one of these leaves the source.
 */
export const THEME_CSS_HOOKS = [
  { selector: '[data-slot="sidebar"]', styles: "app sidebar" },
  { selector: '[data-slot="sidebar-inner"]', styles: "sidebar surface" },
  { selector: "[data-thread-item]", styles: "sidebar thread row" },
  { selector: '[data-thread-item] [aria-current="page"]', styles: "the open thread's row" },
  { selector: '[data-slot="sidebar-footer"]', styles: "sidebar footer" },
  {
    selector: '[data-slot="project-monogram"]',
    styles: "project icon with letters; its svg holds the tile",
  },
  { selector: "[data-layout-pane-id]", styles: "pane" },
  { selector: "[data-layout-pane-focused]", styles: "the focused pane" },
  { selector: "[data-layout-tab-strip]", styles: "a pane's tab strip" },
  { selector: "[data-layout-pane-tab]", styles: "pane tab" },
  {
    selector: "[data-layout-pane-tab][data-joined]",
    styles: "the tab whose content the pane shows",
  },
  { selector: "[data-chat-header]", styles: "chat header" },
  { selector: '[data-workspace-area="conversation"]', styles: "chat area, behind the messages" },
  { selector: ".messages-timeline-scroll", styles: "chat scroller" },
  { selector: "[data-timeline-row-kind]", styles: 'chat row, such as ="message" or ="work"' },
  { selector: '[data-message-role="user"]', styles: "user message row" },
  { selector: "[data-user-message-bubble]", styles: "user message bubble" },
  { selector: '[data-message-role="assistant"]', styles: "assistant message row" },
  { selector: ".chat-markdown", styles: "assistant text" },
  { selector: ".chat-markdown-codeblock", styles: "code block" },
  { selector: "[data-markdown-table]", styles: "table in assistant text" },
  { selector: "[data-chat-composer-form]", styles: "composer" },
  { selector: '[data-slot="composer-host"]', styles: "composer card" },
  { selector: ".composer-tiptap", styles: "composer text" },
  { selector: '[data-slot="composer-tray-row"]', styles: "row under the composer's text box" },
  { selector: "[data-thread-details-card]", styles: "thread details card" },
  { selector: "[data-thread-find-bar]", styles: "find in thread bar" },
  { selector: "[data-thread-terminal-drawer]", styles: "terminal drawer" },
  { selector: "[data-settings-page-scroll]", styles: "settings page" },
  { selector: '[data-slot="button"]', styles: "button" },
  { selector: '[data-slot="input"]', styles: "text input" },
  { selector: '[data-slot="input-control"]', styles: "text input frame, around the input" },
  { selector: '[data-slot="switch"]', styles: "switch" },
  { selector: '[data-slot="select-trigger"]', styles: "select" },
  { selector: '[data-slot="dialog-popup"]', styles: "dialog" },
  { selector: '[data-slot="command-dialog-popup"]', styles: "command palette and file picker" },
  { selector: '[data-slot="popover-popup"]', styles: "popover" },
  { selector: '[data-slot="menu-popup"]', styles: "menu" },
  { selector: '[data-slot="tooltip-popup"]', styles: "tooltip" },
  { selector: '[data-slot="scroll-area-scrollbar"]', styles: "overlay scrollbar" },
  { selector: '[data-slot="scroll-area-thumb"]', styles: "overlay scrollbar thumb" },
] as const;

const LOOK_DEFAULTS = (["accentColor", "interfaceDensity", "surfaceStyle", "chatWidth"] as const)
  .map((option) => `${option} \`${DEFAULT_CLIENT_SETTINGS[option]}\``)
  .join(", ");

/** What an agent needs to restyle the app. `dacre_theme_read` returns it. */
export const THEME_GUIDE = [
  "Themes restyle Dacre on web and desktop. Mobile does not use them.",
  "",
  "Pick the smallest change that does what the user asked:",
  "- Light, dark, or system mode: `appearance`.",
  "- Settings › Appearance options, without publishing a theme: `interfaceDensity` (spacing), `surfaceStyle` (how buttons and the composer are painted), `chatWidth`, and `accentColor`. `accentColor` colors only the stock `dacre` theme; every other theme brings its own `accent`.",
  "- New colors: publish a `theme`. Prefer colors over CSS, and add `css` only for what colors cannot do.",
  "",
  "Colors: `canvas` and `accent` (hex) derive a full palette for the theme's `appearance`, and `colors` overrides single roles. Such a theme has one mode, and choosing it switches the user to that mode. For a theme that works in light and dark, also give `variants.light` or `variants.dark`: the other mode's roles. A variant starts from that mode's stock palette, so give it at least canvas, surface, text, textMuted, border, accent, accentForeground, sidebar, and sidebarForeground.",
  `Roles: ${THEME_COLOR_ROLES.join(", ")}.`,
  "canvas is behind the panes; surface, surfaceRaised, and surfaceOverlay are panels, cards, and menus; text and textMuted are body and secondary text; border and input outline controls, and focus is the focus ring; accent fills main buttons, links, and selections, with accentForeground on it; the sidebar roles paint the sidebar; messageSurface is the user's message bubble; the code and terminal roles paint code blocks and the terminal.",
  "",
  "Readable in every mode you give: text, textMuted, sidebarForeground, messageForeground, codeForeground, and placeholder need 4.5:1 contrast on the color behind them, as do accentForeground on accent and errorForeground on error. focus, input, and icons need 3:1. Keep surfaces a small step from canvas so panes read as layers, use one accent hue, and keep error and warning distinct from the accent.",
  "",
  "CSS: `css` applies after the app's styles, in both modes. Use `.dark` or `:root:not(.dark)` for one mode. A role is `var(--app-theme-<role in kebab case>)`, such as `var(--app-theme-text-muted)`, so a rule that uses it follows the mode.",
  "It cannot load files: no @import, no image-set(), and url() only with data: or #id.",
  'For a background image, copy a JPEG, PNG, or WebP file of up to 16 MB to `<themesDir>/<themeId>.jpg` (or .png, .webp), beside the theme file. CSS shows it with `var(--theme-background-image)`, such as `[data-workspace-area="conversation"] { background: var(--theme-background-image) center / cover no-repeat; }`. Delete the file to remove it. Do not embed images in `css`: it holds 100,000 characters.',
  "The app's own rules can be more specific. If a rule has no effect, add !important.",
  "It cannot reach the terminal text, the file tree, or diff internals. Use color roles for those.",
  "Native scrollbars take `::-webkit-scrollbar` and `::-webkit-scrollbar-thumb`.",
  "Icons are `svg.lucide`. stroke-width, stroke-linecap, and stroke-linejoin restyle them.",
  "",
  "Stable selectors (other class names change between releases, so do not use them):",
  ...THEME_CSS_HOOKS.map((hook) => `- ${hook.selector}: ${hook.styles}`),
  "",
  "You cannot see the result. Make small changes, then ask the user how it looks.",
  "Each change shows the user a notice naming it, with Undo, which puts back their previous theme and options. Settings › Appearance changes them too.",
  `To change it back yourself, set \`dacre\`, the stock Dacre theme, or another built-in theme. The options' defaults are ${LOOK_DEFAULTS}. An empty \`current\` means the stock theme or no environment theme.`,
].join("\n");
