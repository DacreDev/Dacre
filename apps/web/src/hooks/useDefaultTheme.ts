import { isAtomCommandInterrupted, runAtomCommand } from "@dacre/client-runtime/state/runtime";
import type { DefaultLookPreference, EnvironmentId, ServerSettings } from "@dacre/contracts";
import type { ClientSettings } from "@dacre/contracts/settings";
import * as Struct from "effect/Struct";
import { msg } from "gt-react";
import { createElement, type ReactNode } from "react";

import {
  ACCENT_LABELS,
  CHAT_WIDTH_LABELS,
  DENSITY_LABELS,
  SURFACE_STYLE_LABELS,
} from "../components/settings/appearanceLabels";
import { toastManager } from "../components/ui/toast";
import { m } from "../i18n/messages";
import { appAtomRegistry } from "../rpc/atomRegistry";
import { localEnvironmentIdAtom } from "../state/primaryEnvironment";
import { serverEnvironment, themeServerSettingsAtom } from "../state/server";
import {
  getThemeDefinition,
  isReservedThemeId,
  singleAppearanceOf,
  subscribeToCustomThemes,
  type ThemePreferenceMode,
} from "../themePalette";
import {
  getClientSettings,
  isClientSettingsHydrated,
  subscribeClientSettingsHydration,
  updateClientSettings,
} from "./useSettings";
import {
  APPEARANCE_CHOICES,
  getThemeSnapshot,
  readThemeHalvesRaw,
  setAppearanceMode,
  setTheme,
  setThemeSelection,
} from "./useTheme";

const APPLIED_DEFAULT_THEME_STORAGE_PREFIX = "dacre:default-theme-applied:v2:";
const APPLIED_DEFAULT_APPEARANCE_STORAGE_PREFIX = "dacre:default-appearance-applied:v1:";
const APPLIED_DEFAULT_LOOK_STORAGE_PREFIX = "dacre:default-look-applied:v1:";
// Time to judge the new look before Undo goes; hovering the notice pauses it.
const LOOK_NOTICE_TIMEOUT_MS = 15_000;
// The stock theme's name in the theme picker.
const STOCK_THEME_LABEL = "Dacre";

/** Include set time so reasserting the same theme still applies. */
export function defaultThemeGeneration(theme: string, setAt: string): string {
  return setAt.length > 0 ? `${theme}@${setAt}` : theme;
}

export function defaultThemeToApply(input: {
  readonly environmentId: string | null;
  readonly defaultTheme: string;
  readonly defaultThemeSetAt: string;
  readonly appliedGeneration: string | null;
  readonly resolves: boolean;
}): string | null {
  // Empty with a set time means the stock theme was set; with none, no theme was.
  if (input.environmentId === null) return null;
  if (input.defaultTheme.length === 0 && input.defaultThemeSetAt.length === 0) return null;
  const generation = defaultThemeGeneration(input.defaultTheme, input.defaultThemeSetAt);
  if (input.appliedGeneration === generation) return null;
  // The setting and the palette it names arrive independently, so an id that
  // does not resolve yet is not a failure -- adoption re-checks when the
  // published set changes.
  if (!input.resolves) return null;
  return generation;
}

/** A single-appearance theme sets its own mode unless a mode was set with it or after it. */
export function themeSetsOwnMode(input: {
  readonly defaultThemeSetAt: string;
  readonly defaultAppearance: string;
  readonly defaultAppearanceSetAt: string;
}): boolean {
  // ISO timestamps from one server compare correctly as strings.
  return input.defaultAppearance === "" || input.defaultAppearanceSetAt < input.defaultThemeSetAt;
}

function readAppliedGeneration(storageKey: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

function writeAppliedGeneration(storageKey: string, generation: string): void {
  try {
    window.localStorage.setItem(storageKey, generation);
  } catch {}
}

type LookOptions = Partial<
  Pick<ClientSettings, "accentColor" | "interfaceDensity" | "surfaceStyle" | "chatWidth">
>;

/** What adopting environment sets changed on this device, beside the values they replaced. */
interface LookChange {
  readonly theme: {
    readonly label: string;
    readonly before: { readonly theme: string; readonly halves: { light?: string; dark?: string } };
  } | null;
  readonly mode: { readonly set: ThemePreferenceMode; readonly before: ThemePreferenceMode } | null;
  readonly options: { readonly set: LookOptions; readonly before: LookOptions };
  /** The first published theme set it holds; Undo puts back the files from there on. */
  readonly themeSetAt: string | null;
}

const NO_LOOK_CHANGE: LookChange = {
  theme: null,
  mode: null,
  options: { set: {}, before: {} },
  themeSetAt: null,
};

/** Together, they name what both set and put back what was there before the earlier one. */
function mergeLookChanges(earlier: LookChange, later: LookChange): LookChange {
  return {
    theme:
      later.theme === null
        ? earlier.theme
        : { label: later.theme.label, before: earlier.theme?.before ?? later.theme.before },
    mode:
      later.mode === null
        ? earlier.mode
        : { set: later.mode.set, before: earlier.mode?.before ?? later.mode.before },
    options: {
      set: { ...earlier.options.set, ...later.options.set },
      before: { ...later.options.before, ...earlier.options.before },
    },
    themeSetAt: earlier.themeSetAt ?? later.themeSetAt,
  };
}

function adoptDefaultTheme(
  environmentId: EnvironmentId,
  settings: ServerSettings,
): LookChange | null {
  const { defaultTheme, defaultThemeSetAt } = settings;
  const definition = getThemeDefinition(defaultTheme);
  const storageKey = `${APPLIED_DEFAULT_THEME_STORAGE_PREFIX}${environmentId}`;
  const generation = defaultThemeToApply({
    environmentId,
    defaultTheme,
    defaultThemeSetAt,
    appliedGeneration: readAppliedGeneration(storageKey),
    resolves: definition !== null || defaultTheme === "",
  });
  if (generation === null) return null;
  const { theme, appearanceMode } = getThemeSnapshot();
  const before = { theme, halves: readThemeHalvesRaw() };
  if (definition === null) {
    // The stock theme keeps the client's own light, dark, or system mode.
    if (!setTheme(appearanceMode)) return null;
    writeAppliedGeneration(storageKey, generation);
    return { ...NO_LOOK_CHANGE, theme: { label: STOCK_THEME_LABEL, before } };
  }

  // A single-appearance theme needs both preference and appearance writes to take effect.
  if (!setTheme(defaultTheme)) return null;
  const half = singleAppearanceOf(definition);
  const setsMode = half !== null && themeSetsOwnMode(settings);
  // Only record adoption after both writes succeed, so an appearance failure remains retryable.
  if (setsMode && !setAppearanceMode(half)) return null;
  writeAppliedGeneration(storageKey, generation);
  return {
    theme: { label: definition.label, before },
    mode: setsMode && half !== appearanceMode ? { set: half, before: appearanceMode } : null,
    options: NO_LOOK_CHANGE.options,
    // Only a published theme's file can have been replaced by the set.
    themeSetAt: isReservedThemeId(defaultTheme) ? null : defaultThemeSetAt,
  };
}

/** Like the theme, the environment's mode applies once per set, then local choices win. */
function adoptDefaultAppearance(
  environmentId: EnvironmentId,
  settings: ServerSettings,
): LookChange | null {
  const { defaultAppearance, defaultAppearanceSetAt } = settings;
  const storageKey = `${APPLIED_DEFAULT_APPEARANCE_STORAGE_PREFIX}${environmentId}`;
  const generation = defaultThemeToApply({
    environmentId,
    defaultTheme: defaultAppearance,
    defaultThemeSetAt: defaultAppearanceSetAt,
    appliedGeneration: readAppliedGeneration(storageKey),
    resolves: true,
  });
  if (generation === null || defaultAppearance === "") return null;
  const before = getThemeSnapshot().appearanceMode;
  if (!setAppearanceMode(defaultAppearance)) return null;
  writeAppliedGeneration(storageKey, generation);
  return { ...NO_LOOK_CHANGE, mode: { set: defaultAppearance, before } };
}

function definedLookOptions(look: DefaultLookPreference): LookOptions {
  return {
    ...(look.accentColor === undefined ? {} : { accentColor: look.accentColor }),
    ...(look.interfaceDensity === undefined ? {} : { interfaceDensity: look.interfaceDensity }),
    ...(look.surfaceStyle === undefined ? {} : { surfaceStyle: look.surfaceStyle }),
    ...(look.chatWidth === undefined ? {} : { chatWidth: look.chatWidth }),
  };
}

/** Settings › Appearance options apply once per set as well. */
function adoptDefaultLook(
  environmentId: EnvironmentId,
  settings: ServerSettings,
): LookChange | null {
  const { defaultLook, defaultLookSetAt } = settings;
  const storageKey = `${APPLIED_DEFAULT_LOOK_STORAGE_PREFIX}${environmentId}`;
  if (defaultLookSetAt === "" || readAppliedGeneration(storageKey) === defaultLookSetAt)
    return null;
  // Until saved preferences load, the values Undo should put back are unknown.
  if (!isClientSettingsHydrated()) return null;
  const set = definedLookOptions(defaultLook);
  const before = Struct.pick(getClientSettings(), Object.keys(set) as Array<keyof LookOptions>);
  void updateClientSettings(set);
  writeAppliedGeneration(storageKey, defaultLookSetAt);
  return { ...NO_LOOK_CHANGE, options: { set, before } };
}

const modeLabel = (mode: ThemePreferenceMode) =>
  APPEARANCE_CHOICES.find((option) => option.choice === mode)?.label ?? mode;

/** Names each change on its own line, as Settings › Appearance does. */
function describeLookChange({ theme, mode, options: { set } }: LookChange): ReactNode {
  return [
    theme && m(msg("Theme: {theme}", { theme: theme.label })),
    mode && m(msg("Mode: {mode}", { mode: m(modeLabel(mode.set)) })),
    set.accentColor &&
      m(msg("Accent color: {color}", { color: m(ACCENT_LABELS[set.accentColor]) })),
    set.interfaceDensity &&
      m(msg("Density: {density}", { density: m(DENSITY_LABELS[set.interfaceDensity]) })),
    set.surfaceStyle &&
      m(msg("Style: {style}", { style: m(SURFACE_STYLE_LABELS[set.surfaceStyle]) })),
    set.chatWidth && m(msg("Chat width: {width}", { width: m(CHAT_WIDTH_LABELS[set.chatWidth]) })),
  ].flatMap((line) =>
    line ? [createElement("span", { key: line, className: "block" }, line)] : [],
  );
}

/** Puts back what the change replaced here, and asks the server for the theme files it replaced. */
function undoLookChange(environmentId: EnvironmentId, change: LookChange): void {
  if (change.theme !== null) {
    setThemeSelection(change.theme.before.theme, change.theme.before.halves);
  }
  if (change.mode !== null) setAppearanceMode(change.mode.before);
  if (Object.keys(change.options.before).length > 0) {
    void updateClientSettings(change.options.before);
  }
  if (change.themeSetAt === null) return;
  void runAtomCommand(
    appAtomRegistry,
    serverEnvironment.undoThemeChange,
    { environmentId, input: { since: change.themeSetAt } },
    { reportFailure: false },
  ).then((result) => {
    if (result._tag === "Success" || isAtomCommandInterrupted(result)) return;
    toastManager.add({
      type: "warning",
      title: m(msg("Theme not restored")),
      description: m(msg("Could not put back the theme's previous version on the server.")),
    });
  });
}

let openNotice: {
  readonly id: ReturnType<typeof toastManager.add>;
  readonly environmentId: EnvironmentId;
  readonly change: LookChange;
} | null = null;

/** One notice at a time: a change while it shows joins it, so Undo goes back past both. */
function showLookChangeNotice(environmentId: EnvironmentId, change: LookChange): void {
  const joined = openNotice?.environmentId === environmentId ? openNotice : null;
  if (openNotice !== null && joined === null) toastManager.close(openNotice.id);
  const merged = joined === null ? change : mergeLookChanges(joined.change, change);
  const notice = {
    type: "info" as const,
    title: m(msg("Appearance changed")),
    description: describeLookChange(merged),
    // Restarts the countdown when a later change joins.
    timeout: LOOK_NOTICE_TIMEOUT_MS,
    actionProps: {
      children: m(msg("Undo")),
      onClick: () => {
        if (openNotice !== null) toastManager.close(openNotice.id);
        undoLookChange(environmentId, merged);
      },
    },
  };
  if (joined !== null) {
    toastManager.update(joined.id, notice);
    openNotice = { ...joined, change: merged };
    return;
  }
  const id = toastManager.add({
    ...notice,
    onClose: () => {
      if (openNotice?.id === id) openNotice = null;
    },
  });
  openNotice = { id, environmentId, change: merged };
}

/**
 * Applies the environment's theme, mode, and appearance options once per set, and names what that
 * changed in a notice whose Undo puts back what was there.
 */
export function adoptEnvironmentLook(environmentId: EnvironmentId, settings: ServerSettings): void {
  const changes = [
    adoptDefaultTheme(environmentId, settings),
    adoptDefaultAppearance(environmentId, settings),
    adoptDefaultLook(environmentId, settings),
  ].filter((change) => change !== null);
  if (changes.length === 0) return;
  const change = changes.reduce(mergeLookChanges);
  if (change.theme === null && change.mode === null && Object.keys(change.options.set).length === 0)
    return;
  showLookChangeNotice(environmentId, change);
}

function adoptDefaults(): void {
  if (typeof window === "undefined") return;
  const environmentId = appAtomRegistry.get(localEnvironmentIdAtom);
  if (environmentId === null) return;
  adoptEnvironmentLook(environmentId, appAtomRegistry.get(themeServerSettingsAtom));
}

/**
 * Applies the theme environment's default theme once per generation. Start it after the
 * environment theme sync so a first-run client adopting the environment's own theme finds it
 * already in the library; it re-checks when published or custom palettes change, so a theme
 * that resolves late still applies, and when saved preferences load, so the options can.
 */
export function startDefaultThemeAdoption(): () => void {
  const unsubscribes = [
    appAtomRegistry.subscribe(localEnvironmentIdAtom, adoptDefaults),
    appAtomRegistry.subscribe(themeServerSettingsAtom, adoptDefaults),
    subscribeToCustomThemes(adoptDefaults),
    subscribeClientSettingsHydration(adoptDefaults),
  ];
  adoptDefaults();
  return () => {
    for (const unsubscribe of unsubscribes) unsubscribe();
  };
}
