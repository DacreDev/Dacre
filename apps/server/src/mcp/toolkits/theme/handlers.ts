import { OrchestratorMcpFailure, ServerSettingsError } from "@dacre/contracts";
import { THEME_GUIDE } from "@dacre/shared/themeCss";
import { MOBILE_THEME_IDS } from "@dacre/shared/themePalettes";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";
import * as EnvironmentTheme from "../../../environmentTheme.ts";
import * as ThreadCommandExecutor from "../../../orchestration-v2/ThreadCommandExecutor.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";
import * as McpToolAccess from "../../McpToolAccess.ts";
import { unavailable } from "../../threadAccess.ts";
import { ThemeToolkit } from "./tools.ts";

const isServerSettingsError = Schema.is(ServerSettingsError);

export const layer = McpToolAccess.toLayer(ThemeToolkit, {
  dacre_theme_read: McpToolAccess.reads(({ themeId }) =>
    Effect.gen(function* () {
      const themes = yield* EnvironmentTheme.EnvironmentThemeService;
      const {
        current,
        themesDir,
        themes: published,
        theme,
      } = yield* themes.read(themeId).pipe(
        Effect.catchTags({
          EnvironmentThemeRefusedError: (error) =>
            Effect.fail(
              new OrchestratorMcpFailure({ code: "invalid_request", message: error.message }),
            ),
          ServerSettingsError: () => Effect.fail(unavailable()),
        }),
      );
      return {
        current,
        builtIn: MOBILE_THEME_IDS,
        published: published.map(({ id, name, css, background }) => ({
          id,
          name,
          hasCss: Boolean(css),
          hasBackground: background !== undefined,
        })),
        ...(theme === undefined ? {} : { theme: Struct.omit(theme, ["id", "background"]) }),
        themesDir,
        guide: THEME_GUIDE,
      };
    }),
  ),
  dacre_theme_set: McpToolAccess.writesEnvironment((params, check) =>
    Effect.gen(function* () {
      const { themeId, theme, appearance, ...look } = params;
      const options = Object.keys(look).length > 0 ? { look } : {};
      const input =
        themeId !== undefined
          ? { themeId, theme, appearance, ...options }
          : theme === undefined && (appearance !== undefined || "look" in options)
            ? { appearance, ...options }
            : undefined;
      if (input === undefined) {
        return yield* new OrchestratorMcpFailure({
          code: "invalid_request",
          message:
            "Give `themeId`, `appearance`, or an appearance option. `theme` needs a `themeId`.",
        });
      }
      const scope = yield* McpInvocationContext.McpInvocationContext;
      const executor = yield* ThreadCommandExecutor.ThreadCommandExecutor;
      const themes = yield* EnvironmentTheme.EnvironmentThemeService;
      const set = Effect.gen(function* () {
        // The turn may have ended, or the thread's modes changed, while this waited for the lock.
        yield* check;
        const { replaced } = yield* themes.apply(input).pipe(
          Effect.catchTags({
            EnvironmentThemeRefusedError: (error) =>
              Effect.fail(
                new OrchestratorMcpFailure({ code: "invalid_request", message: error.message }),
              ),
            // A managed policy's lock says who manages the setting; other failures say nothing.
            EnvironmentThemeNotSelectedError: ({ cause }) =>
              Effect.fail(
                isServerSettingsError(cause) && cause.operation === "write-managed-setting"
                  ? new OrchestratorMcpFailure({
                      code: "capability_denied",
                      message: cause.message,
                    })
                  : unavailable(),
              ),
          }),
        );
        return {
          ...(themeId === undefined ? {} : { themeId }),
          ...(appearance === undefined ? {} : { appearance }),
          ...look,
          published: theme !== undefined,
          replaced,
        };
      });
      return yield* scope.thread === undefined
        ? set
        : executor.withLock(scope.thread.threadId, set);
    }),
  ),
});
