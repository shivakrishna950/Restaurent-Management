// Money is added up in whole paise (integers) to avoid floating point errors.
export const toPaise = (rupees: { toString(): string } | number) =>
  Math.round(Number(rupees.toString()) * 100);

export function calculateBill(
  lines: { unitPrice: { toString(): string } | number; quantity: number }[],
  taxRatePercent: number,
) {
  const subtotal = lines.reduce((sum, l) => sum + toPaise(l.unitPrice) * l.quantity, 0);
  // The rate has at most 2 decimals, so scale it to an integer too.
  const tax = Math.round((subtotal * Math.round(taxRatePercent * 100)) / 10_000);
  return {
    subtotal: subtotal / 100,
    tax: tax / 100,
    total: (subtotal + tax) / 100,
  };
}
