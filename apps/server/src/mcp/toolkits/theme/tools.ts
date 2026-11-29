import {
  AccentColor,
  ChatWidth,
  DefaultThemePreference,
  EnvironmentThemeFile,
  EnvironmentThemeId,
  InterfaceDensity,
  OrchestratorMcpFailure,
  SurfaceStyle,
} from "@dacre/contracts";
import * as Schema from "effect/Schema";
import { Tool, Toolkit } from "effect/ai";
import * as EnvironmentTheme from "../../../environmentTheme.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";
import * as ThreadCommandExecutor from "../../../orchestration-v2/ThreadCommandExecutor.ts";
import * as ThreadManagementService from "../../../orchestration-v2/ThreadManagementService.ts";

const Appearance = Schema.Literals(["light", "dark", "system"]);

const shared = {
  failure: OrchestratorMcpFailure,
  failureMode: "return" as const,
  dependencies: [
    McpInvocationContext.McpInvocationContext,
    ThreadManagementService.ThreadManagementService,
    EnvironmentTheme.EnvironmentThemeService,
    ThreadCommandExecutor.ThreadCommandExecutor,
  ],
};

const ThemeReadTool = Tool.make("dacre_theme_read", {
  ...shared,
  description:
    "Read Dacre's own themes and the guide to restyle it: color roles, contrast, CSS selectors, and appearance options. Call before `dacre_theme_set`.",
  parameters: Schema.Struct({
    themeId: Schema.optionalKey(
      EnvironmentThemeId.annotate({ description: "Also return this published theme's file." }),
    ),
  }),
  success: Schema.Struct({
    current: DefaultThemePreference,
    builtIn: Schema.Array(Schema.String),
    published: Schema.Array(
      Schema.Struct({
        id: EnvironmentThemeId,
        name: Schema.String,
        hasCss: Schema.Boolean,
        hasBackground: Schema.Boolean,
      }),
    ),
    theme: Schema.optionalKey(EnvironmentThemeFile),
    themesDir: Schema.String,
    guide: Schema.String,
  }),
})
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Destructive, false);

const ThemeSetTool = Tool.make("dacre_theme_set", {
  ...shared,
  description:
    "Restyle Dacre itself, only when the user asks. With `theme`, publish it as `themeId` (same id updates it) and switch this server's web app and this machine's desktop app to it, not remote desktop apps. Without `theme`, switch to a built-in or published `themeId`. `appearance` sets light, dark, or system mode; `accentColor`, `interfaceDensity`, `surfaceStyle`, and `chatWidth` set those Settings › Appearance options. Give only what should change. Each client shows the user a notice naming the change, with Undo. Live full-access or default caller thread only.",
  parameters: Schema.Struct({
    themeId: Schema.optionalKey(EnvironmentThemeId),
    theme: Schema.optionalKey(EnvironmentThemeFile),
    appearance: Schema.optionalKey(Appearance),
    accentColor: Schema.optionalKey(
      AccentColor.annotate({
        description:
          "Buttons, links, and focus rings in the stock `dacre` theme. Other themes use their own `accent`.",
      }),
    ),
    interfaceDensity: Schema.optionalKey(
      InterfaceDensity.annotate({ description: "Spacing across the whole app." }),
    ),
    surfaceStyle: Schema.optionalKey(
      SurfaceStyle.annotate({
        description:
          "How buttons, switches, and the composer are painted. Settings names them Standard (gradient-rim), Flat, Soft (soft-gradient), Gloss (aqua-gloss-full), Accent gloss (aqua-blue: main buttons in the accent color), and Outline (gradient-rim-everywhere).",
      }),
    ),
    chatWidth: Schema.optionalKey(
      ChatWidth.annotate({ description: "How wide messages and the composer grow." }),
    ),
  }),
  success: Schema.Struct({
    themeId: Schema.optionalKey(EnvironmentThemeId),
    appearance: Schema.optionalKey(Appearance),
    accentColor: Schema.optionalKey(AccentColor),
    interfaceDensity: Schema.optionalKey(InterfaceDensity),
    surfaceStyle: Schema.optionalKey(SurfaceStyle),
    chatWidth: Schema.optionalKey(ChatWidth),
    published: Schema.Boolean,
    /** The published theme replaced one with the same id. */
    replaced: Schema.Boolean,
  }),
}).annotate(Tool.Destructive, true);

export const ThemeToolkit = Toolkit.make(ThemeReadTool, ThemeSetTool);
