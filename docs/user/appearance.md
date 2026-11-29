# Appearance and themes

On web and desktop, open **Settings → Appearance** to choose a theme and follow the system
appearance or stay in light or dark mode. **Black chrome** is light mode with a black window and
sidebar around the light panes. To use different themes for light and dark mode, select
the corresponding preview within each theme. Appearance preferences are saved separately on each
device or browser.

On web and desktop, use **Change theme** in the command palette to select a theme without leaving chat.
Press **Cmd+Option+A** on macOS or **Ctrl+Alt+A** on Windows/Linux to open the theme picker directly.
Use **Change appearance** in the command palette to choose System, Light, Black chrome, or Dark
independently of the theme. **Cmd+Option+Shift+A** on macOS or **Ctrl+Alt+Shift+A** on
Windows/Linux cycles through those modes. Customize these shortcuts under **Settings → Keybindings**.

## App icon

On web and desktop, open **Settings → Appearance** and choose **App icon**, or use **Change app
icon** in the command palette, to pick the black, Sunrise, or Blueprint icon or an older Dacre
icon. Desktop shows it in the Dock or taskbar, and the browser shows it in the tab. **Default**
returns to your build's own icon. The choice is saved separately on each device.

On macOS, the chosen icon shows in the Dock while Dacre runs; when it is closed, the Dock and
Finder show the default icon.

## Style

On web and desktop, **Style** in **Settings → Appearance** sets how buttons and controls are
painted, independently of the theme: **Standard** (the default), **Flat**, **Soft**, **Gloss**,
**Accent gloss**, or **Outline**. Accent gloss paints main buttons, the send button, and switches
in the theme's accent color.

## Math

Turn on **Render math** in **Settings → Appearance** to typeset LaTeX in messages and Markdown
previews on web and desktop. It reads `$…$`, `$$…$$`, `\(…\)`, and `\[…\]`, outside of code.
Fenced `math` blocks also render. Formulas work in tables, including absolute-value bars.
Dollar amounts such as `$5 and $10` stay text; write `\$` to keep any other dollar sign literal.
Wide formulas scroll horizontally while the surrounding text wraps. Copying a formula or
exporting a table preserves the TeX.

The composer keeps TeX source editable, including when rich text is enabled. The Render math
preference is saved separately on each device.

## Motion

The main sidebar, right panel, and terminal drawer open and close with a short 150 ms animation by
default. The **Panel animations** slider sets it from 0 ms (off) to 400 ms. Moving between threads
always snaps to the selected thread's panel state without replaying its transitions.

Moving around the layout (switching workspaces, focusing a column off screen, opening and closing
panes, the overview) always animates, whatever the slider says. Reduced motion in your operating
system makes all of it, and the panels, instant.

## Custom themes

On web and desktop, choose **Create theme** to adjust a palette, or import a Dacre or VS Code
theme. The theme editor's color picker lets you select an area of the app to find the color to
change. Export your theme as JSON to share it.

### Custom CSS

For a change that colors cannot make, open **Custom CSS** in the theme editor. The CSS is saved with
the theme, applies after Dacre's own styles on web and desktop, and is included in exports. Use
`.dark` or `:root:not(.dark)` to target one appearance.

Custom CSS cannot load files. `@import`, `image-set()`, and `url()` are ignored, except `url()`
with a `data:` address or an `#id`. This keeps an imported theme from sending what is on your screen
to another site. For a full-size image, use a [background image](#background-image).

Class names in the app change between releases. For rules that keep working, target `data-slot`
and other `data-` attributes, such as `[data-chat-header]` or `[data-slot="button"]`.

If a rule hides something you need, run `dacre theme set rose` on the server to switch to a
built-in theme, or press **Cmd+Option+A** on macOS or **Ctrl+Alt+A** on Windows/Linux to pick
another theme.

## Ask an agent to restyle Dacre

An agent can restyle Dacre for you. Choose **Customize** in the sidebar to start a thread for it, or ask in any thread, for example "give Dacre a solarized theme
for light and dark mode", "make Dacre compact with flat buttons", or "make the chat header taller".
It can publish an [environment theme](#environment-themes) with colors and CSS, switch between
light, dark, and system mode, and set the accent color, density, style, and chat width from
**Settings → Appearance**. The accent color applies to the Dacre theme; other themes bring their
own.

The web app the agent's server serves, and the desktop app on that machine, switch to the new look
and show a notice naming what changed. Choose **Undo** in the notice to return to your previous
theme and options, including an earlier version of a theme the agent edited. You can also change
them back in **Settings → Appearance**. The agent's thread must run in Full access.

## Environment themes

Environment themes and defaults come from the server serving your web app or the desktop app's
main local environment. With the desktop app's local environment off, they come from the
[background service](./background-service.md) on the same machine while the app is connected to
it. Other connections do not use them.

Select a published theme in **Settings → Appearance** to follow its palette as the server updates
it. **Duplicate** makes an independent copy you can edit. A saved custom theme with the same ID
takes precedence. If the server stops publishing the selected theme, Dacre falls back to its
standard theme.

Run this on the server to set a default and switch connected clients to it:

```bash
dacre theme set nightfall
```

Clients that are offline apply it when they reconnect. Each client applies the setting once;
choosing another theme afterward sticks until the next `dacre theme set`. Run the command again to
reapply it, even if the name is unchanged.

`dacre theme clear` removes the default without changing anyone's current theme. `dacre theme show` lists
the default and published themes.

### Publish a theme

Save a theme exported from Dacre into `~/.dacre/userdata/themes/` on the server, or the `themes`
directory under your custom state directory. The filename supplies the theme ID: `nightfall.json`
can be selected with `dacre theme set nightfall`. Keep the filename stable when updating its colors.
Do not use `system`, `light`, `dark`, or a built-in theme's ID.

For an integration that generates a palette, this shorter format also works:

```json
{
  "name": "Nightfall",
  "appearance": "dark",
  "canvas": "#1a1b26",
  "accent": "#7aa2f7",
  "colors": {
    "terminalSelection": "#292e42",
    "error": "#f7768e"
  }
}
```

Set `appearance` to `light` or `dark` and supply hex colors for `canvas` and `accent`. Dacre
generates the rest. The optional `colors` overrides use the names in the theme editor's advanced
view. An optional `css` string adds [custom CSS](#custom-css).

Write updates to a temporary file and rename it into place so clients never read a partial theme.
Invalid files are not published.

### Background image

A published theme can have a full-size background image. Ask an agent, for example "use
~/Pictures/wallpaper.jpg as Dacre's background", or save a JPEG, PNG, or WebP file of up to
16 MB beside the theme file: `nightfall.jpg` beside `nightfall.json`. The theme's CSS decides
where the image shows:

```css
[data-workspace-area="conversation"] {
  background: var(--theme-background-image) center / cover no-repeat;
}
```

Delete the image file to remove it.
