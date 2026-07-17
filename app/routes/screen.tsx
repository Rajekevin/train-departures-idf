import { createFileRoute } from "@tanstack/react-router";
import { StationScreen } from "~/components/StationScreen";

export const Route = createFileRoute("/screen")({
  component: ScreenPage,
});

function ScreenPage() {
  return <StationScreen />;
}