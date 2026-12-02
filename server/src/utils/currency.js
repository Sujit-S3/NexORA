// NexORA — Phone Country Code & Currency Resolution

const DIAL_CODE_TO_CURRENCY = {
  '+91': 'INR',
  '+1': 'USD',
  '+44': 'GBP',
  '+971': 'AED',
  '+49': 'EUR',
  '+33': 'EUR',
  '+39': 'EUR',
  '+34': 'EUR',
  '+31': 'EUR',
  '+32': 'EUR',
  '+43': 'EUR',
  '+351': 'EUR',
  '+353': 'EUR',
  '+358': 'EUR',
  '+30': 'EUR',
  '+61': 'AUD',
  '+65': 'SGD',
  '+81': 'JPY',
  '+41': 'CHF',
  '+966': 'SAR',
  '+86': 'CNY',
};

const DB_PERSISTABLE_CURRENCIES = ['INR', 'USD', 'GBP', 'EUR', 'AED'];
const SORTED_DIAL_CODES = Object.keys(DIAL_CODE_TO_CURRENCY).sort((a, b) => b.length - a.length);

const normalizeDialInput = (raw = '') => {
  const cleaned = String(raw || '').trim().replace(/[\s()-]/g, '');
  if (!cleaned) {
    return '';
  }
  if (cleaned.startsWith('00')) {
    return `+${cleaned.slice(2)}`;
  }
  return cleaned;
};

const resolveFromDialString = (dialString) => {
  if (!dialString) {
    return null;
  }
  const prefixed = dialString.startsWith('+') ? dialString : `+${dialString}`;
  const matched = SORTED_DIAL_CODES.find((code) => prefixed.startsWith(code));
  if (matched) {
    return DIAL_CODE_TO_CURRENCY[matched];
  }
  return prefixed === '+91' ? 'INR' : 'USD';
};

/**
 * Resolves display currency from a user's international mobile number or country dial code.
 * Indian numbers (+91) always map to INR; other countries map to their local currency.
 */
const resolveCurrencyFromPhone = (countryCode, mobile, fallbackCurrency = 'INR') => {
  const cleanMobile = normalizeDialInput(mobile);
  if (cleanMobile.startsWith('+')) {
    return resolveFromDialString(cleanMobile);
  }

  const cleanCode = normalizeDialInput(countryCode);
  if (cleanCode) {
    return resolveFromDialString(cleanCode);
  }

  return fallbackCurrency || 'INR';
};

/**
 * Maps any resolved currency to a User.currency schema-compatible enum value.
 */
const toPersistableCurrency = (currency) => (
  DB_PERSISTABLE_CURRENCIES.includes(currency) ? currency : 'USD'
);

module.exports = {
  DIAL_CODE_TO_CURRENCY,
  DB_PERSISTABLE_CURRENCIES,
  resolveCurrencyFromPhone,
  toPersistableCurrency,
};
