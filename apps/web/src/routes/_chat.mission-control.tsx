import { createFileRoute, redirect } from "@tanstack/react-router";

// Removed pages: an old link or saved tab lands on Home.
export const Route = createFileRoute("/_chat/mission-control")({
  beforeLoad: () => {
    throw redirect({ to: "/home", replace: true });
  },
});
