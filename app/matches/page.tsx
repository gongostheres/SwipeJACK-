import { MatchesPanel } from "@/components/matches/MatchesPanel";

export default function MatchesPage() {
  return (
    <main className="h-dvh overflow-hidden flex flex-col" style={{ paddingBottom: "64px" }}>
      <MatchesPanel />
    </main>
  );
}
