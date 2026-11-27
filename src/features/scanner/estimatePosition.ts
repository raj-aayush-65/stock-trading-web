import type { SavedRiskSettings } from '@/features/profile/usRiskContracts';

export function estimatePosition(settings: SavedRiskSettings, entry: string, stop: string) {
  const amounts = [settings.capitalUsd, settings.lossLimitUsd, entry, stop];
  // Align decimal places before integer division so a fractional share always rounds down.
  const scale = Math.max(...amounts.map((amount) => amount.split('.')[1]?.length ?? 0));
  const [capital, limit, entryPrice, stopPrice] = amounts.map((amount) => {
    const [whole, fraction = ''] = amount.split('.');
    return BigInt(whole + fraction.padEnd(scale, '0'));
  });
  if (stopPrice <= 0n || entryPrice <= stopPrice) return null;

  const riskPerShare = entryPrice - stopPrice;
  const capitalShares = capital / entryPrice;
  const riskShares = limit / riskPerShare;
  const shares = capitalShares < riskShares ? capitalShares : riskShares;
  const units = 10n ** BigInt(scale);
  return {
    shares: Number(shares),
    costUsd: Number(shares * entryPrice) / Number(units),
    stopLossUsd: Number(shares * riskPerShare) / Number(units),
  };
}
