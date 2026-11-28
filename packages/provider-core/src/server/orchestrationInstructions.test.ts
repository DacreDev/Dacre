import { assert, describe, it } from "@effect/vitest";

import {
  DACRE_DEVICE_TOOL_INSTRUCTIONS,
  DACRE_DEVICE_TOOL_INSTRUCTIONS_WITH_TOOL_SEARCH,
  DACRE_ORCHESTRATION_INSTRUCTIONS,
  dacreAcpPromptWithInstructions,
  dacreOrchestrationPrompt,
  dacreOrchestrationSystemPrompt,
} from "./orchestrationInstructions.ts";

describe("Dacre device instructions", () => {
  it("route device work through device_open and give Claude the line that loads the tools", () => {
    for (const intent of ["`device_list`", "`device_open`", "`agent-device`", "ssh", "`hostId`"]) {
      assert.include(DACRE_DEVICE_TOOL_INSTRUCTIONS, intent);
    }
    assert.notInclude(DACRE_DEVICE_TOOL_INSTRUCTIONS, "ToolSearch");
    const loadLine =
      " Load them with ToolSearch `select:mcp__dacre__device_list,mcp__dacre__device_open,mcp__dacre__device_screenshot,mcp__dacre__device_close`.";
    assert.include(DACRE_DEVICE_TOOL_INSTRUCTIONS_WITH_TOOL_SEARCH, loadLine);
    assert.equal(
      DACRE_DEVICE_TOOL_INSTRUCTIONS_WITH_TOOL_SEARCH.replace(loadLine, ""),
      DACRE_DEVICE_TOOL_INSTRUCTIONS,
    );
  });

  it("open the app before the returned command's snapshots, screenshots and input", () => {
    assert.include(
      DACRE_DEVICE_TOOL_INSTRUCTIONS,
      "its snapshots, screenshots and input need `open <app>` first,",
    );
  });

  it("keep the failure rule from taking over or closing a session another thread holds", () => {
    // agent-device's DEVICE_IN_USE advice is to rerun with the owner's --session or close it first.
    assert.include(
      DACRE_DEVICE_TOOL_INSTRUCTIONS,
      "follow its advice once, but never reuse or close another session unless the user explicitly asked; if it still fails,",
    );
  });

  it("reach OpenCode and Cursor only when the session holds device access", () => {
    assert.include(dacreOrchestrationSystemPrompt(true, true), DACRE_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(dacreOrchestrationSystemPrompt(true, false), "## Dacre devices");
    assert.isUndefined(dacreOrchestrationSystemPrompt(false, true));

    const firstRun = (hasDeviceTools: boolean) =>
      dacreOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasDacreMcp: true,
        hasDeviceTools,
        orchestrationDelivered: false,
        deviceInstructionsDelivered: false,
      });
    assert.include(firstRun(true), DACRE_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(firstRun(false), "## Dacre devices");

    const laterRun = (deviceInstructionsDelivered: boolean) =>
      dacreOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasDacreMcp: true,
        hasDeviceTools: true,
        orchestrationDelivered: true,
        deviceInstructionsDelivered,
      });
    assert.include(laterRun(false), DACRE_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(laterRun(false), DACRE_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(laterRun(true), "Check the login screen.");

    // A provider's own guidance reaches a conversation that already had the rest.
    const providerRun = (providerInstructionsDelivered: boolean) =>
      dacreOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasDacreMcp: true,
        hasDeviceTools: false,
        orchestrationDelivered: true,
        deviceInstructionsDelivered: false,
        providerInstructions: "Mark awaited shells.",
        providerInstructionsDelivered,
      });
    assert.include(providerRun(false), "Mark awaited shells.");
    assert.notInclude(providerRun(false), DACRE_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(providerRun(true), "Check the login screen.");
  });

  it("reach ACP agents again when device access changes mid-thread", () => {
    const state = {
      interactionMode: "default",
      hasDacreMcp: true,
      hasDeviceTools: false,
    } as const;
    const withDevices = dacreAcpPromptWithInstructions({
      prompt: "Check the login screen.",
      state: { ...state, hasDeviceTools: true },
      previousState: state,
    });
    assert.include(withDevices, DACRE_DEVICE_TOOL_INSTRUCTIONS);
    assert.equal(
      dacreAcpPromptWithInstructions({ prompt: "Again.", state, previousState: state }),
      "Again.",
    );
    assert.notInclude(dacreAcpPromptWithInstructions({ prompt: "Hi.", state }), "## Dacre devices");
    const withProxy = dacreAcpPromptWithInstructions({
      prompt: "Render a chart.",
      state: { ...state, toolExposure: "deferred-proxy" },
    });
    assert.include(withProxy, "including `delegate_task`");
    assert.include(withProxy, "tool_call({ name, arguments })");
    assert.notInclude(dacreAcpPromptWithInstructions({ prompt: "Hi.", state }), "tool_call(");
  });
});
