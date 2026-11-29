import { useGT } from "gt-react";
import { BookOpenIcon, BugIcon, GitCompareArrowsIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "../ui/button";

/** Starter prompts above a new thread's composer; picking one fills the composer to edit and send.
 * Prompts reach the agent in English, like every agent-facing text; only the labels are translated. */
export function DraftHeroSuggestions({ onPick }: { readonly onPick: (prompt: string) => void }) {
  const gt = useGT();
  const suggestions: ReadonlyArray<{ icon: ReactNode; label: string; prompt: string }> = [
    {
      icon: <BookOpenIcon />,
      label: gt("Explain how this project fits together"),
      prompt:
        "Explain how this project fits together: its main parts, how they talk to each other, and where to start reading.",
    },
    {
      icon: <BugIcon />,
      label: gt("Find a bug and fix it with a test"),
      prompt: "Find a real bug in this project, write a failing test for it, then fix it.",
    },
    {
      icon: <GitCompareArrowsIcon />,
      label: gt("Review my uncommitted changes"),
      prompt: "Review my uncommitted changes for bugs, missing tests, and anything unclear.",
    },
  ];
  return (
    <div role="list" aria-label={gt("Suggestions")} className="flex flex-col items-start gap-0.5">
      {suggestions.map((suggestion, index) => (
        <div
          role="listitem"
          key={suggestion.label}
          className="motion-safe:animate-row-in"
          style={{ animationDelay: `${120 + index * 60}ms` }}
        >
          <Button variant="ghost-muted" size="sm" onClick={() => onPick(suggestion.prompt)}>
            {suggestion.icon}
            {suggestion.label}
          </Button>
        </div>
      ))}
    </div>
  );
}
