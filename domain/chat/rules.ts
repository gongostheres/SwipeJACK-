export function normalizeChatText(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}
