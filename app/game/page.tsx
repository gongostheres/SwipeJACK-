import { GameTable } from "@/components/table/GameTable";

export default function GamePage() {
  return (
    <main className="flex h-dvh flex-col overflow-hidden" style={{ paddingBottom: "64px" }}>
      <GameTable />
    </main>
  );
}
