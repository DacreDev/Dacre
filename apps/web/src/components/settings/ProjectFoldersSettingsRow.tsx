import { useGT } from "gt-react";

import { Switch } from "../ui/switch";
import { SettingsRow } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";
import { useScopedSettings, useUpdateScopedSettings } from "./useScopedSettings";

export function ProjectFoldersSettingsRow() {
  const searchableSetting = useSearchableSetting();
  const settings = useScopedSettings();
  const updateSettings = useUpdateScopedSettings();
  const gt = useGT();
  return (
    <SettingsRow
      {...searchableSetting("project-folders")}
      devicePreference
      description={gt(
        "Show threads under their projects. Pinned threads stay on top, and Snoozed and Settled stay below the projects.",
      )}
      control={
        <Switch
          checked={settings.sidebarProjectFolders}
          onCheckedChange={(checked) => updateSettings({ sidebarProjectFolders: Boolean(checked) })}
          aria-label={gt("Group threads by project")}
        />
      }
    >
      {settings.sidebarProjectFolders ? (
        <div className="mt-2 mb-2 ps-3">
          <ProjectFolderMultilineRow />
        </div>
      ) : null}
    </SettingsRow>
  );
}

function ProjectFolderMultilineRow() {
  const searchableSetting = useSearchableSetting();
  const settings = useScopedSettings();
  const updateSettings = useUpdateScopedSettings();
  const gt = useGT();
  return (
    <SettingsRow
      {...searchableSetting("project-folders-multiline")}
      devicePreference
      className="px-0 py-2 sm:px-0"
      description={gt(
        "Show folder threads on two lines: the title, then the branch, pull request, and agent.",
      )}
      control={
        <Switch
          checked={settings.boringSidebarMultilineRows}
          onCheckedChange={(checked) =>
            updateSettings({ boringSidebarMultilineRows: Boolean(checked) })
          }
          aria-label={gt("Two-line folder rows")}
        />
      }
    />
  );
}
