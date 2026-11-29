import { describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import { DraftHeroSuggestions } from "./DraftHeroSuggestions";

describe("new-thread suggestions", () => {
  it("hands the full prompt to the composer when one is picked", async () => {
    const onPick = vi.fn();
    await using screen = await render(<DraftHeroSuggestions onPick={onPick} />);
    const list = screen.getByRole("list", { name: "Suggestions" });
    await expect.element(list).toBeVisible();
    expect(list.getByRole("listitem").elements()).toHaveLength(3);

    await userEvent.click(
      screen.getByRole("button", { name: "Find a bug and fix it with a test" }),
    );
    expect(onPick).toHaveBeenCalledExactlyOnceWith(
      "Find a real bug in this project, write a failing test for it, then fix it.",
    );
  });
});
