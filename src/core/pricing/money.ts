export function moneyFormatter(locale: string, currency: string) {
  const format = new Intl.NumberFormat(locale, {
    style: 'currency', currency, currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  return (cents: number) => format.format(cents / 100);
}
