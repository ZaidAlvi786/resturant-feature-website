/** All amounts are integers in the currency's minor unit (cents). */
export function formatMoney(minor: number, currency: string): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(minor / 100);
}
export const bps = (amount: number, rate: number) => Math.round((amount * rate) / 10_000);
