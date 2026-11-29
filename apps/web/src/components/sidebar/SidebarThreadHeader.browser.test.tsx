import { createRef } from "react";
import { describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import { SidebarProvider } from "../ui/sidebar";
import { SidebarThreadHeader } from "./SidebarThreadHeader";

describe("sidebar header places", () => {
  it("offers New thread, Home and Customize above the thread search", async () => {
    const onNewThread = vi.fn();
    const onHome = vi.fn();
    const onCustomize = vi.fn();
    await using screen = await render(
      <SidebarProvider>
        <SidebarThreadHeader
          hasProjects={false}
          projectScope={null}
          onNewThread={onNewThread}
          homeActive
          onHome={onHome}
          onCustomize={onCustomize}
          newThreadDisabled={false}
          newThreadShortcutLabel={null}
          searchInputRef={createRef<HTMLInputElement>()}
          searchQuery=""
          onSearchQueryChange={() => {}}
          onSearchKeyDown={() => {}}
          isSearching={false}
          searchResultCount={0}
          activeSearchResultIndex={0}
          onClearSearch={() => {}}
        />
      </SidebarProvider>,
    );

    const home = screen.getByRole("button", { name: "Home", exact: true });
    await expect.element(home).toHaveAttribute("aria-current", "page");
    await userEvent.click(screen.getByRole("button", { name: "New thread", exact: true }));
    await userEvent.click(home);
    await userEvent.click(screen.getByRole("button", { name: "Customize", exact: true }));
    expect(onNewThread).toHaveBeenCalledOnce();
    expect(onHome).toHaveBeenCalledOnce();
    expect(onCustomize).toHaveBeenCalledOnce();
    await expect.element(screen.getByRole("combobox", { name: "Search threads" })).toBeVisible();
  });
});
