import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateInvoiceTotals,
  calculateLineTotal,
  formatMoney,
  getCurrencyExponent,
  toMinorUnits,
} from "./money";

describe("money utilities", () => {
  it("handles the floating-point trap (0.1 + 0.2)", () => {
    assert.equal(toMinorUnits(0.1 + 0.2, "USD"), 30);
    assert.equal(
      toMinorUnits(0.1, "USD") + toMinorUnits(0.2, "USD"),
      toMinorUnits(0.3, "USD"),
    );
  });

  it("converts major units safely including binary edge cases", () => {
    assert.equal(toMinorUnits(19.99, "USD"), 1999);
    assert.equal(toMinorUnits(1.005, "USD"), 101);
    assert.equal(toMinorUnits(0, "EUR"), 0);
    assert.equal(toMinorUnits(250.5, "INR"), 25050);
  });

  it("supports zero-decimal currency (JPY)", () => {
    assert.equal(getCurrencyExponent("JPY"), 0);
    assert.equal(getCurrencyExponent("jpy"), 0);
    assert.equal(toMinorUnits(500, "JPY"), 500);
    assert.equal(toMinorUnits(500.6, "JPY"), 501);
    assert.equal(formatMoney(500, "JPY"), "¥500");
  });

  it("calculates 18% GST accurately (taxBps = 1800)", () => {
    const totals = calculateInvoiceTotals(
      [{ quantity: 1, unitPriceMinor: 10000 }],
      1800,
      1,
      "INR",
      "INR",
    );

    assert.deepEqual(totals, {
      subtotalMinor: 10000,
      taxMinor: 1800,
      totalMinor: 11800,
      homeTotalMinor: 11800,
    });
  });

  it("handles fractional quantities (1.5 hours) and rounds minor units", () => {
    assert.equal(calculateLineTotal(1.5, 10000), 15000);
    assert.equal(calculateLineTotal(1.5, 333), 500);

    const totals = calculateInvoiceTotals(
      [
        { quantity: 1.5, unitPriceMinor: 12000 },
        { quantity: 0.5, unitPriceMinor: 5000 },
      ],
      1800,
      1,
      "USD",
      "USD",
    );

    assert.deepEqual(totals, {
      subtotalMinor: 20500,
      taxMinor: 3690,
      totalMinor: 24190,
      homeTotalMinor: 24190,
    });
  });

  it("converts USD -> INR with the same exponent (2 -> 2)", () => {
    const totals = calculateInvoiceTotals(
      [{ quantity: 1, unitPriceMinor: 10000 }],
      1800,
      83.5,
      "USD",
      "INR",
    );

    assert.deepEqual(totals, {
      subtotalMinor: 10000,
      taxMinor: 1800,
      totalMinor: 11800,
      homeTotalMinor: 985300,
    });
  });

  it("converts JPY -> USD accounting for exponent difference (0 -> 2)", () => {
    const totals = calculateInvoiceTotals(
      [{ quantity: 1, unitPriceMinor: 10000 }],
      0,
      0.0067,
      "JPY",
      "USD",
    );

    assert.deepEqual(totals, {
      subtotalMinor: 10000,
      taxMinor: 0,
      totalMinor: 10000,
      homeTotalMinor: 6700,
    });
  });

  it("converts USD -> JPY accounting for exponent difference (2 -> 0)", () => {
    const totals = calculateInvoiceTotals(
      [{ quantity: 1, unitPriceMinor: 10000 }],
      1000,
      150.25,
      "USD",
      "JPY",
    );

    assert.deepEqual(totals, {
      subtotalMinor: 10000,
      taxMinor: 1000,
      totalMinor: 11000,
      homeTotalMinor: 16528,
    });
  });

  it("handles zero tax correctly", () => {
    const totals = calculateInvoiceTotals(
      [
        { quantity: 2, unitPriceMinor: 2500 },
        { quantity: 1, unitPriceMinor: 1999 },
      ],
      0,
      1,
      "GBP",
      "GBP",
    );

    assert.deepEqual(totals, {
      subtotalMinor: 6999,
      taxMinor: 0,
      totalMinor: 6999,
      homeTotalMinor: 6999,
    });
  });

  it("throws on negative and non-finite inputs", () => {
    assert.throws(() => toMinorUnits(-1, "USD"), RangeError);
    assert.throws(() => toMinorUnits(-0.01, "JPY"), RangeError);
    assert.throws(() => toMinorUnits(Number.NaN, "USD"), RangeError);
    assert.throws(() => toMinorUnits(Number.POSITIVE_INFINITY, "USD"), RangeError);
    assert.throws(() => toMinorUnits(Number.NEGATIVE_INFINITY, "EUR"), RangeError);

    assert.throws(() => calculateLineTotal(-1.5, 1000), RangeError);
    assert.throws(() => calculateLineTotal(1, -100), RangeError);
    assert.throws(() => calculateInvoiceTotals([], -100, 1, "USD", "USD"), RangeError);
    assert.throws(() => calculateInvoiceTotals([], 0, 0, "USD", "USD"), RangeError);
    assert.throws(() => calculateInvoiceTotals([], 0, -1, "USD", "USD"), RangeError);
    assert.throws(() => getCurrencyExponent("XYZ"), Error);
  });

  it("formats currency values using Intl.NumberFormat", () => {
    assert.equal(formatMoney(1999, "USD"), "$19.99");
    assert.equal(formatMoney(123456, "INR"), "₹1,234.56");
    assert.equal(formatMoney(500, "JPY"), "¥500");
    assert.equal(formatMoney(2500, "EUR"), "€25.00");
    assert.equal(formatMoney(2500, "GBP"), "£25.00");
    assert.equal(formatMoney(2500, "CAD"), "CA$25.00");
    assert.equal(formatMoney(2500, "AUD"), "A$25.00");
  });
});
