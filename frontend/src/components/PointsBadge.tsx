import { Coins } from "lucide-react";

export function PointsBadge({ balance }: { balance: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/30 bg-lime-400/10 px-3 py-1 text-xs font-semibold text-lime-300">
      <Coins className="h-3.5 w-3.5" />
      {balance} pts
    </span>
  );
}
