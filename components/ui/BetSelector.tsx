import { ChipToken } from "@/components/ui/ChipToken";

const BET_OPTIONS = [10, 20, 50, 100, 200] as const;

export function BetSelector({ bet, balance, disabled, onChange }: {
  bet: number; balance: number; disabled?: boolean; onChange: (bet: number) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="label">Ставка</p>
      <div className="flex flex-wrap gap-2">
        {BET_OPTIONS.map((v) => (
          <ChipToken
            key={v}
            value={v}
            active={v === bet}
            disabled={Boolean(disabled || v > balance)}
            onClick={() => onChange(v)}
          />
        ))}
      </div>
    </div>
  );
}
