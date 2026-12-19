export interface RfqScoringSnapshot {
  readonly snapshotId: string;
  readonly effectiveFrom: string;
  readonly effectiveTo: string;
  readonly priceWeightBps: number;
  readonly leadTimeWeightBps: number;
}

export interface VendorQuote {
  readonly vendorId: string;
  readonly unitPriceText: string;
  readonly quantity: number;
  readonly freightText: string;
  readonly leadTimeDays: number;
}

export interface RankedVendorQuote {
  readonly vendorId: string;
  readonly landedTotalFormatted: string;
  readonly compositeScoreBps: number;
}

export interface DomainResultV1<T> {
  readonly schemaVersion: 'DomainResult/v1';
  readonly domain: 'rfq-compare';
  readonly pinnedSnapshotId: string;
  readonly data: T;
  readonly warnings: readonly string[];
}

function parseCents(raw: string): bigint {
  const clean = raw.trim().replace(/[,_\s¥$]/g, '');
  if (!/^\d+(\.\d+)?$/.test(clean)) throw new Error(`Invalid price: ${raw}`);
  const [w, f = ''] = clean.split('.');
  return BigInt(w ?? '0') * 100n + BigInt(f.padEnd(2, '0').slice(0, 2));
}

function formatCents(v: bigint): string {
  return `${(v / 100n).toString()}.${(v % 100n).toString().padStart(2, '0')}`;
}

export function compareRfqQuotesV2(
  quotes: readonly VendorQuote[],
  snapshot: RfqScoringSnapshot,
  asOfDate: string,
): DomainResultV1<readonly RankedVendorQuote[]> {
  const warnings: string[] = [];
  if (asOfDate < snapshot.effectiveFrom || asOfDate > snapshot.effectiveTo) {
    warnings.push(`RFQ scoring snapshot ${snapshot.snapshotId} is outside effective period.`);
  }
  const totals = quotes.map((q) => ({
    q,
    landed: parseCents(q.unitPriceText) * BigInt(q.quantity) + parseCents(q.freightText),
  }));
  const minLanded = totals.reduce((min, x) => (x.landed < min ? x.landed : min), totals[0]?.landed ?? 1n);
  const minLead = totals.reduce((min, x) => Math.min(min, x.q.leadTimeDays), totals[0]?.q.leadTimeDays ?? 1);

  const ranked = totals
    .map(({ q, landed }) => {
      const priceScore = landed > 0n ? Number((minLanded * BigInt(snapshot.priceWeightBps)) / landed) : 0;
      const leadScore = q.leadTimeDays > 0 ? Math.floor((minLead * snapshot.leadTimeWeightBps) / q.leadTimeDays) : 0;
      return {
        vendorId: q.vendorId,
        landedTotalFormatted: formatCents(landed),
        compositeScoreBps: priceScore + leadScore,
      };
    })
    .sort((a, b) => b.compositeScoreBps - a.compositeScoreBps);

  return {
    schemaVersion: 'DomainResult/v1',
    domain: 'rfq-compare',
    pinnedSnapshotId: snapshot.snapshotId,
    data: ranked,
    warnings,
  };
}
