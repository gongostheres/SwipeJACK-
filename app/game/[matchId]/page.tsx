import Link from "next/link";
import { GameTable } from "@/components/table/GameTable";

export default async function MatchGamePage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId } = await params;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <header className="mb-5 space-y-2">
        <p className="kicker text-xs font-semibold text-amber-300">Swipejack Casino</p>
        <h1 className="display-title text-3xl text-amber-100">Матч и игра</h1>
        <p className="text-sm text-amber-50/80">После завершения раунда переходи в чат с оппонентом.</p>
        <div className="flex gap-2 text-sm">
          <Link href={`/chat/${matchId}`} className="chips px-3 py-1.5">
            Открыть чат
          </Link>
          <Link href="/matches" className="chips px-3 py-1.5">
            Мои матчи
          </Link>
        </div>
      </header>

      <GameTable matchId={matchId} />
    </main>
  );
}
