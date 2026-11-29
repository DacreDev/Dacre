import { expect, it } from "@effect/vitest";
import {
  EnvironmentId,
  type EnvironmentThemeFile,
  ProviderInstanceId,
  ServerSettingsError,
  ThreadId,
} from "@dacre/contracts";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";

import {
  EnvironmentThemeNotSelectedError,
  EnvironmentThemeRefusedError,
  EnvironmentThemeService,
} from "../../../environmentTheme.ts";
import * as ThreadCommandExecutor from "../../../orchestration-v2/ThreadCommandExecutor.ts";
import * as ThreadManagement from "../../../orchestration-v2/ThreadManagementService.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";
import * as McpToolAccess from "../../McpToolAccess.ts";
import { liveThreadShell } from "../../McpToolAccess.testkit.ts";
import * as ThemeHandlers from "./handlers.ts";
import { ThemeToolkit } from "./tools.ts";

const environmentId = EnvironmentId.make("environment:theme");
const threadId = ThreadId.make("thread:theme");
const AGENT_THEME = {
  name: "Agent Look",
  appearance: "dark",
  canvas: "#101010",
  accent: "#7aa2f7",
  css: "[data-chat-header] { border-bottom: 1px solid red; }",
} satisfies EnvironmentThemeFile;

type ApplyInput = Parameters<EnvironmentThemeService["Service"]["apply"]>[0];

/** Runs `dacre_theme_set` as a thread in `modes`, recording what reached the service. */
const themeTools = (modes: Parameters<typeof liveThreadShell>[1] = {}) => {
  const applied: Array<ApplyInput> = [];
  const layer = McpToolAccess.HandlersLayer.layer(ThemeHandlers.layer).pipe(
    Layer.provideMerge(
      Layer.mergeAll(
        ThreadCommandExecutor.layer,
        Layer.succeed(McpInvocationContext.McpInvocationContext, {
          environmentId,
          requestNamespace: "provider:theme",
          thread: {
            threadId,
            providerSessionId: "provider:theme",
            providerInstanceId: ProviderInstanceId.make("codex"),
          },
          client: undefined,
          capabilities: new Set(["orchestration" as const]),
          issuedAt: 0,
        }),
        Layer.mock(ThreadManagement.ThreadManagementService)({
          getThreadShell: () => Effect.succeed(liveThreadShell(threadId, modes)),
        }),
        Layer.mock(EnvironmentThemeService)({
          apply: (input) => {
            applied.push(input);
            const themeId = "themeId" in input ? input.themeId : undefined;
            if (themeId === "missing") {
              return Effect.fail(
                new EnvironmentThemeRefusedError({
                  themeId,
                  problem: "is not a built-in or published theme.",
                }),
              );
            }
            if (themeId === "locked") {
              return Effect.fail(
                new EnvironmentThemeNotSelectedError({
                  themeId,
                  cause: new ServerSettingsError({
                    settingsPath: "settings.json",
                    operation: "write-managed-setting",
                    managedSetting: "defaultTheme",
                    managedBy: "Acme",
                  }),
                }),
              );
            }
            return Effect.succeed({ replaced: themeId === "agent-look" });
          },
        }),
      ),
    ),
  );
  const call = (params: Schema.Json) =>
    Effect.gen(function* () {
      const toolkit = yield* ThemeToolkit;
      return yield* toolkit.handle("dacre_theme_set", params).pipe(
        Stream.unwrap,
        Stream.runCollect,
        Effect.map((parts) => parts.at(-1)?.result),
      );
    }).pipe(Effect.provide(layer));
  return { applied, call };
};

it.effect("applies the theme through the service and reports a refusal as an invalid request", () =>
  Effect.gen(function* () {
    const { call } = themeTools();
    expect(yield* call({ themeId: "agent-look", theme: AGENT_THEME })).toEqual({
      themeId: "agent-look",
      published: true,
      replaced: true,
    });
    expect(yield* call({ themeId: "grove" })).toEqual({
      themeId: "grove",
      published: false,
      replaced: false,
    });
    expect(yield* call({ appearance: "dark" })).toEqual({
      appearance: "dark",
      published: false,
      replaced: false,
    });
    expect(yield* call({ theme: AGENT_THEME })).toMatchObject({ code: "invalid_request" });
    expect(yield* call({})).toMatchObject({ code: "invalid_request" });
    expect(yield* call({ themeId: "missing" })).toMatchObject({
      code: "invalid_request",
      message: 'Theme "missing" is not a built-in or published theme.',
    });
    expect(yield* call({ themeId: "locked" })).toMatchObject({
      code: "capability_denied",
      message: "defaultTheme is managed by Acme and cannot be changed.",
    });
  }),
);

it.effect("sets appearance options alone or with a theme, and says what it changed", () =>
  Effect.gen(function* () {
    const { applied, call } = themeTools();
    expect(
      yield* call({ accentColor: "violet", interfaceDensity: "compact", surfaceStyle: "flat" }),
    ).toEqual({
      accentColor: "violet",
      interfaceDensity: "compact",
      surfaceStyle: "flat",
      published: false,
      replaced: false,
    });
    expect(yield* call({ themeId: "grove", appearance: "light", chatWidth: "wide" })).toEqual({
      themeId: "grove",
      appearance: "light",
      chatWidth: "wide",
      published: false,
      replaced: false,
    });
    expect(applied).toEqual([
      {
        appearance: undefined,
        look: { accentColor: "violet", interfaceDensity: "compact", surfaceStyle: "flat" },
      },
      { themeId: "grove", theme: undefined, appearance: "light", look: { chatWidth: "wide" } },
    ]);
  }),
);

it.effect("refuses a caller below full access before the look changes", () =>
  Effect.gen(function* () {
    const { applied, call } = themeTools({ runtimeMode: "approval-required" });
    expect(yield* call({ accentColor: "rose" })).toMatchObject({ code: "capability_denied" });
    expect(yield* call({ themeId: "agent-look", theme: AGENT_THEME })).toMatchObject({
      code: "capability_denied",
    });
    expect(applied).toEqual([]);
  }),
);
