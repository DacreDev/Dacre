import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import { SidebarProvider } from "../ui/sidebar";
import { SidebarChromeFooter } from "./SidebarChrome";

describe("sidebar footer", () => {
  // With no app rail, the footer is the only way to these places on a wide window.
  it("shows Settings, Home and Usage on a desktop-width window", async () => {
    await page.viewport(1280, 800);
    await using screen = await render(
      <SidebarProvider>
        <SidebarChromeFooter />
      </SidebarProvider>,
      { router: "/" },
    );
    for (const name of ["Settings", "Home", "Usage"]) {
      await expect.element(screen.getByRole("button", { name, exact: true })).toBeVisible();
    }
  });
});
