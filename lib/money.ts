export const CURRENCY_EXPONENTS = {
  JPY: 0,
  USD: 2,
  EUR: 2,
  GBP: 2,
  INR: 2,
  CAD: 2,
  AUD: 2,
} as const;

export type SupportedCurrency = keyof typeof CURRENCY_EXPONENTS;

export interface InvoiceLineItem {
  quantity: number;
  unitPriceMinor: number;
}

export interface InvoiceTotals {
  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
  homeTotalMinor: number;
}

const BPS_DENOMINATOR = 10_000;

function normalizeCurrency(currency: string): SupportedCurrency {
  const normalized = currency.trim().toUpperCase();
  if (!Object.hasOwn(CURRENCY_EXPONENTS, normalized)) {
    throw new Error(`Unsupported currency: "${currency}"`);
  }
  return normalized as SupportedCurrency;
}

export function getCurrencyExponent(currency: string): number {
  return CURRENCY_EXPONENTS[normalizeCurrency(currency)];
}

export function toMinorUnits(majorAmount: number, currency: string): number {
  if (!Number.isFinite(majorAmount) || majorAmount < 0) {
    throw new RangeError(
      `majorAmount must be a finite non-negative number, got ${majorAmount}`,
    );
  }

  const exponent = getCurrencyExponent(currency);
  const factor = 10 ** exponent;
  const scaled = majorAmount * factor;
  // Nudge up by one relative ULP so binary representations just below .5 (e.g. 1.005 * 100) round half-up.
  const rounded = Math.round(scaled * (1 + Number.EPSILON));

  if (!Number.isSafeInteger(rounded)) {
    throw new RangeError(`Converted minor unit value exceeds safe integer range`);
  }

  return rounded === 0 ? 0 : rounded;
}

export function calculateLineTotal(
  quantity: number,
  unitPriceMinor: number,
): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError(
      `quantity must be a finite non-negative number, got ${quantity}`,
    );
  }
  if (
    !Number.isFinite(unitPriceMinor) ||
    !Number.isInteger(unitPriceMinor) ||
    unitPriceMinor < 0
  ) {
    throw new RangeError(
      `unitPriceMinor must be a non-negative integer, got ${unitPriceMinor}`,
    );
  }

  const total = Math.round(quantity * unitPriceMinor);

  if (!Number.isSafeInteger(total)) {
    throw new RangeError(`Line total exceeds safe integer range`);
  }

  return total === 0 ? 0 : total;
}

export function calculateInvoiceTotals(
  items: InvoiceLineItem[],
  taxBps: number,
  fxRate: number,
  invoiceCurrency: string,
  homeCurrency: string,
): InvoiceTotals {
  if (
    !Number.isFinite(taxBps) ||
    !Number.isInteger(taxBps) ||
    taxBps < 0 ||
    taxBps > BPS_DENOMINATOR
  ) {
    throw new RangeError(
      `taxBps must be an integer between 0 and ${BPS_DENOMINATOR}, got ${taxBps}`,
    );
  }
  if (!Number.isFinite(fxRate) || fxRate <= 0) {
    throw new RangeError(`fxRate must be a finite positive number, got ${fxRate}`);
  }

  const invoiceExponent = getCurrencyExponent(invoiceCurrency);
  const homeExponent = getCurrencyExponent(homeCurrency);

  let subtotalMinor = 0;
  for (const item of items) {
    subtotalMinor += calculateLineTotal(item.quantity, item.unitPriceMinor);
    if (!Number.isSafeInteger(subtotalMinor)) {
      throw new RangeError(`Subtotal exceeds safe integer range`);
    }
  }

  const taxMinor = Math.round((subtotalMinor * taxBps) / BPS_DENOMINATOR);
  const totalMinor = subtotalMinor + taxMinor;

  const exponentDiff = homeExponent - invoiceExponent;
  const scaledHomeTotal =
    exponentDiff >= 0
      ? totalMinor * fxRate * 10 ** exponentDiff
      : (totalMinor * fxRate) / 10 ** -exponentDiff;
  const homeTotalMinor = Math.round(scaledHomeTotal);

  if (
    !Number.isSafeInteger(taxMinor) ||
    !Number.isSafeInteger(totalMinor) ||
    !Number.isSafeInteger(homeTotalMinor)
  ) {
    throw new RangeError(`Calculated invoice total exceeds safe integer range`);
  }

  return {
    subtotalMinor,
    taxMinor,
    totalMinor,
    homeTotalMinor,
  };
}

export function formatMoney(
  minorUnits: number,
  currency: string,
  locale = "en-US",
): string {
  if (!Number.isFinite(minorUnits)) {
    throw new RangeError(`minorUnits must be a finite number, got ${minorUnits}`);
  }

  const normalized = normalizeCurrency(currency);
  const exponent = CURRENCY_EXPONENTS[normalized];
  const majorAmount = minorUnits / 10 ** exponent;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: normalized,
    minimumFractionDigits: exponent,
    maximumFractionDigits: exponent,
  }).format(majorAmount);
}
