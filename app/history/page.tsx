import { HistoryPanel } from "@/components/history/HistoryPanel";

export default function HistoryPage() {
  return (
    <main className="h-dvh overflow-hidden flex flex-col" style={{ paddingBottom: "64px" }}>
      <HistoryPanel />
    </main>
  );
}
