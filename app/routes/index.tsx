import { createFileRoute } from "@tanstack/react-router";
import { DepartureBoard } from "~/components/DepartureBoard";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return <DepartureBoard />;
}