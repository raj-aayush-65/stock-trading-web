import type { ReplayResult } from './contracts';

export function replayNetPerShare(
  replay: ReplayResult,
  feePerShare: string,
  slippageBps: string,
): string | null {
  if (!replay.entryPrice || !replay.exitPrice || !replay.grossPerShare) return null;
  if (!/^\d{1,7}(\.\d{1,4})?$/.test(feePerShare) || !/^\d{1,4}(\.\d{1,2})?$/.test(slippageBps)) {
    return null;
  }
  const bps = Number(slippageBps);
  if (bps >= 10_000) return null;
  const slippage = (Number(replay.entryPrice) + Number(replay.exitPrice)) * (bps / 10_000);
  return (Number(replay.grossPerShare) - Number(feePerShare) - slippage).toFixed(4);
}
