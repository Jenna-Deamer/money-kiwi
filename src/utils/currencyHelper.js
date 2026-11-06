const DEFAULT_LOCALE = 'en-CA';
const DEFAULT_CURRENCY = 'CAD';

const formatterCache = new Map();

function getFormatter(locale, currency) {
  const key = `${locale}:${currency}`;

  if (!formatterCache.has(key)) {
    formatterCache.set(
      key,
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  }

  return formatterCache.get(key);
}

export const formatCurrency = (
  value,
  { locale = DEFAULT_LOCALE, currency = DEFAULT_CURRENCY } = {}
) => {
  if (value === null || value === undefined || value === '') return '—';

  const amount = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(amount)) return '—';

  return getFormatter(locale, currency).format(amount);
};
