import { DEFAULT_SERVER_SETTINGS, EnvironmentId, type ServerSettings } from "@dacre/contracts";
import { type ClientSettings, DEFAULT_CLIENT_SETTINGS } from "@dacre/contracts/settings";
import { expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { render } from "../../test/render";
import { ToastProvider } from "../components/ui/toast";
import type { ThemePreferenceMode } from "../themePalette";
import { adoptEnvironmentLook } from "./useDefaultTheme";
import { __setClientSettingsForTests, getClientSettings } from "./useSettings";
import { getThemeSnapshot, refreshTheme, setAppearanceMode, setTheme } from "./useTheme";

const DEVICE_STORAGE_KEYS = [
  "dacre:theme",
  "dacre:theme-appearance-mode",
  "dacre:theme-halves:v1",
  "dacre:client-settings:v1",
];

/** This device's own look for one test, put back when it ends. */
function deviceLook(look: {
  readonly theme: string;
  readonly mode: ThemePreferenceMode;
  readonly settings: ClientSettings;
}): Disposable {
  const saved = DEVICE_STORAGE_KEYS.map((key) => [key, localStorage.getItem(key)] as const);
  __setClientSettingsForTests(look.settings);
  setTheme(look.theme);
  setAppearanceMode(look.mode);
  return {
    [Symbol.dispose]: () => {
      for (const [key, value] of saved) {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      }
      __setClientSettingsForTests(DEFAULT_CLIENT_SETTINGS);
      refreshTheme();
    },
  };
}

it("names what environment sets changed in one notice, and Undo puts back this device's look", async () => {
  const environmentId = EnvironmentId.make("environment:look-notice");
  using _look = deviceLook({
    theme: "rose",
    mode: "light",
    settings: { ...DEFAULT_CLIENT_SETTINGS, accentColor: "teal", chatWidth: "full" },
  });
  await using _screen = await render(<ToastProvider>{null}</ToastProvider>);

  const themeSet: ServerSettings = {
    ...DEFAULT_SERVER_SETTINGS,
    defaultTheme: "grove",
    defaultThemeSetAt: "2026-11-28T10:00:00.000Z",
    defaultAppearance: "dark",
    defaultAppearanceSetAt: "2026-11-28T10:00:00.000Z",
  };
  const lookSet: ServerSettings = {
    ...themeSet,
    defaultLook: { accentColor: "violet", interfaceDensity: "compact" },
    defaultLookSetAt: "2026-11-28T10:00:05.000Z",
  };
  adoptEnvironmentLook(environmentId, themeSet);
  adoptEnvironmentLook(environmentId, lookSet);

  expect(getThemeSnapshot()).toMatchObject({ theme: "grove", appearanceMode: "dark" });
  expect(getClientSettings()).toMatchObject({
    accentColor: "violet",
    interfaceDensity: "compact",
    chatWidth: "full",
  });
  for (const line of ["Theme: Grove", "Mode: Dark", "Accent color: Violet", "Density: Compact"]) {
    await expect.element(page.getByText(line, { exact: true })).toBeVisible();
  }
  expect(page.getByText("Appearance changed").elements()).toHaveLength(1);

  await page.getByRole("button", { name: "Undo" }).click();

  await expect.element(page.getByText("Appearance changed")).not.toBeInTheDocument();
  expect(getThemeSnapshot()).toMatchObject({ theme: "rose", appearanceMode: "light" });
  expect(getClientSettings()).toMatchObject({
    accentColor: "teal",
    interfaceDensity: "default",
    chatWidth: "full",
  });

  // Each set applies once, so seeing it again leaves the restored look alone.
  adoptEnvironmentLook(environmentId, lookSet);
  expect(getThemeSnapshot().theme).toBe("rose");
  expect(getClientSettings().accentColor).toBe("teal");
});
