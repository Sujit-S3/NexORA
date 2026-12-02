// NexORA — Currency Formatter & Phone-Country Currency Store

// Fixed exchange rates (Base: INR)
export const EXCHANGE_RATES = {
  INR: 1,
  USD: 0.012,
  GBP: 0.0094,
  EUR: 0.011,
  AED: 0.044,
  AUD: 0.0185,
  CAD: 0.0165,
  SGD: 0.016,
  JPY: 1.8,
  CHF: 0.0105,
  SAR: 0.045,
  CNY: 0.087,
};

export const LOCALES = {
  INR: 'en-IN',
  USD: 'en-US',
  GBP: 'en-GB',
  EUR: 'de-DE',
  AED: 'ar-AE',
  AUD: 'en-AU',
  CAD: 'en-CA',
  SGD: 'en-SG',
  JPY: 'ja-JP',
  CHF: 'de-CH',
  SAR: 'ar-SA',
  CNY: 'zh-CN',
};

export const COUNTRY_CURRENCY_OPTIONS = [
  { code: '+91', label: 'India (+91)', currency: 'INR', symbol: '₹' },
  { code: '+1', label: 'US / Canada (+1)', currency: 'USD', symbol: '$' },
  { code: '+44', label: 'UK (+44)', currency: 'GBP', symbol: '£' },
  { code: '+971', label: 'UAE (+971)', currency: 'AED', symbol: 'د.إ' },
  { code: '+49', label: 'Germany / EU (+49)', currency: 'EUR', symbol: '€' },
  { code: '+33', label: 'France / EU (+33)', currency: 'EUR', symbol: '€' },
  { code: '+39', label: 'Italy / EU (+39)', currency: 'EUR', symbol: '€' },
  { code: '+34', label: 'Spain / EU (+34)', currency: 'EUR', symbol: '€' },
  { code: '+61', label: 'Australia (+61)', currency: 'AUD', symbol: 'A$' },
  { code: '+65', label: 'Singapore (+65)', currency: 'SGD', symbol: 'S$' },
  { code: '+81', label: 'Japan (+81)', currency: 'JPY', symbol: '¥' },
  { code: '+41', label: 'Switzerland (+41)', currency: 'CHF', symbol: 'CHF' },
  { code: '+966', label: 'Saudi Arabia (+966)', currency: 'SAR', symbol: 'SAR' },
  { code: '+86', label: 'China (+86)', currency: 'CNY', symbol: 'CN¥' },
];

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

const SORTED_DIAL_CODES = Object.keys(DIAL_CODE_TO_CURRENCY).sort((a, b) => b.length - a.length);

const normalizeDialInput = (raw = '') => {
  const cleaned = String(raw || '').trim().replace(/[\s()-]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('00')) return `+${cleaned.slice(2)}`;
  return cleaned;
};

const resolveFromDialString = (dialString) => {
  if (!dialString) return null;
  const prefixed = dialString.startsWith('+') ? dialString : `+${dialString}`;
  const matched = SORTED_DIAL_CODES.find((code) => prefixed.startsWith(code));
  if (matched) return DIAL_CODE_TO_CURRENCY[matched];
  return 'USD';
};

export const resolveCurrencyFromPhone = (countryCode, mobile, fallbackCurrency = 'INR') => {
  const cleanMobile = normalizeDialInput(mobile);
  if (cleanMobile.startsWith('+')) {
    return resolveFromDialString(cleanMobile);
  }

  const cleanCode = normalizeDialInput(countryCode);
  if (cleanCode) {
    return resolveFromDialString(cleanCode);
  }

  return EXCHANGE_RATES[fallbackCurrency] ? fallbackCurrency : 'INR';
};

export const resolveUserCurrency = (user) => {
  if (!user) return 'INR';
  return resolveCurrencyFromPhone(user.countryCode, user.mobile, user.currency || 'INR');
};

let activeCurrency = 'INR';
const listeners = new Set();

export const getActiveCurrency = () => activeCurrency;

export const setActiveCurrency = (currency) => {
  const next = EXCHANGE_RATES[currency] ? currency : 'INR';
  if (next === activeCurrency) return;
  activeCurrency = next;
  listeners.forEach((listener) => listener());
};

export const subscribeCurrency = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/**
 * Format a number as a currency string.
 * @param {number} amountInINR - Amount to format (Base INR)
 * @param {string} [currency] - ISO 4217 currency code (defaults to active signed-in user currency)
 * @returns {string} Formatted currency string, e.g. "₹1,299"
 */
export const formatCurrency = (amountInINR, currency) => {
  if (amountInINR === null || amountInINR === undefined) return '—';

  const targetCurrency = EXCHANGE_RATES[currency] ? currency : activeCurrency;
  const rate = EXCHANGE_RATES[targetCurrency] || 1;
  const locale = LOCALES[targetCurrency] || 'en-IN';
  const convertedAmount = amountInINR * rate;
  const maxDecimals = targetCurrency === 'JPY' ? 0 : 2;

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: targetCurrency,
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(convertedAmount);
};

/**
 * Calculate discount percentage.
 * @param {number} original - Original price
 * @param {number} discounted - Discounted price
 * @returns {number} Percentage off (rounded)
 */
export const calcDiscountPercent = (original, discounted) => {
  if (!original || !discounted || discounted >= original) return 0;
  return Math.round(((original - discounted) / original) * 100);
};

/**
 * Format number with K/M suffix for large values.
 * e.g. 1500 → "1.5K"
 * @param {number} num
 * @returns {string}
 */
export const formatCompact = (num) => {
  if (num === null || num === undefined) return '0';
  return new Intl.NumberFormat('en', { notation: 'compact', compactDisplay: 'short' }).format(num);
};
