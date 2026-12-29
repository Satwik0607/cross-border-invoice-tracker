export interface FxRateResult {
  rate: number;
  date: string;
}

const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

interface FrankfurterResponse {
  date?: unknown;
  rates?: Record<string, unknown>;
}

export async function fetchFxRate(
  from: string,
  to: string,
): Promise<FxRateResult> {
  const base = from.trim().toUpperCase();
  const quote = to.trim().toUpperCase();

  if (!CURRENCY_CODE_PATTERN.test(base) || !CURRENCY_CODE_PATTERN.test(quote)) {
    throw new Error(`Invalid currency code pair: "${from}" → "${to}"`);
  }

  if (base === quote) {
    return {
      rate: 1,
      date: new Date().toISOString().slice(0, 10),
    };
  }

  const response = await fetch(
    `https://api.frankfurter.app/latest?from=${base}&to=${quote}`,
    { cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch FX rate for ${base} → ${quote} (HTTP ${response.status})`,
    );
  }

  const data = (await response.json()) as FrankfurterResponse;
  const rate = data.rates?.[quote];

  if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) {
    throw new Error(
      `Invalid FX rate returned for ${base} → ${quote}: ${String(rate)}`,
    );
  }

  if (typeof data.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
    throw new Error(`Invalid FX date returned for ${base} → ${quote}`);
  }

  return {
    rate,
    date: data.date,
  };
}
