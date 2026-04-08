import { ChatPanel } from "@/components/chat/ChatPanel";

export default async function ChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <ChatPanel matchId={id} />
    </main>
  );
}
