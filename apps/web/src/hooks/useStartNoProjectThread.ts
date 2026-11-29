import { scopeProjectRef } from "@dacre/client-runtime/environment";
import { useAtomValue } from "@effect/atom-react";

import { localEnvironmentIdAtom } from "../state/primaryEnvironment";
import { useNewThreadHandler } from "./useHandleNewThread";
import { useScratchProject } from "./useScratchProject";

/**
 * Opens a draft without a project on this computer's environment, the one whose look Dacre
 * follows, with `prompt` in its composer. Resolves false when no draft opened, as when the
 * server offers no scratch folder (that failure toasts).
 */
export function useStartNoProjectThread(): (prompt: string) => Promise<boolean> {
  const environmentId = useAtomValue(localEnvironmentIdAtom);
  const { openScratchProject } = useScratchProject();
  const handleNewThread = useNewThreadHandler();
  return async (prompt) => {
    if (environmentId === null) return false;
    const project = await openScratchProject(environmentId);
    if (project === null) return false;
    const opened = await handleNewThread(scopeProjectRef(project.environmentId, project.id), {
      prompt,
    });
    return opened !== null;
  };
}
