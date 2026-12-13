// Universal Currency Formatter & Helper for Quantyrex Markets

export const CURRENCY_SYMBOLS = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
  NGN: "₦",
  JPY: "¥",
  CNY: "¥",
  CAD: "C$",
  AUD: "A$",
  CHF: "CHF ",
  ZAR: "R",
  AED: "AED ",
  SAR: "SAR ",
  BRL: "R$",
  MXN: "Mex$",
  KES: "KSh ",
  GHS: "GH₵",
  PHP: "₱",
  IDR: "Rp",
  MYR: "RM",
  SGD: "S$",
  HKD: "HK$",
  KRW: "₩",
  THB: "฿",
  VND: "₫",
  TRY: "₺",
  RUB: "₽",
  NZD: "NZ$",
  PLN: "zł"
};

export const DEFAULT_RATES = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  INR: 87.0,
  NGN: 1500,
  CAD: 1.35,
  AUD: 1.50,
  CHF: 0.88,
  JPY: 155,
  ZAR: 18.2,
  AED: 3.67,
  SAR: 3.75,
  BRL: 5.70,
  MXN: 20.3,
  KES: 129,
  GHS: 15.5
};

export function extractCurrencyCode(raw) {
  if (!raw) return "USD";
  const str = String(raw).trim().toUpperCase();
  if (str.includes("EUR") || str.includes("EURO") || str.includes("€")) return "EUR";
  if (str.includes("GBP") || str.includes("POUND") || str.includes("£")) return "GBP";
  if (str.includes("INR") || str.includes("RUPEE") || str.includes("₹")) return "INR";
  if (str.includes("NGN") || str.includes("NAIRA") || str.includes("₦")) return "NGN";
  if (str.includes("CAD")) return "CAD";
  if (str.includes("AUD")) return "AUD";
  if (str.includes("JPY") || str.includes("YEN") || str.includes("¥")) return "JPY";
  if (str.includes("CHF")) return "CHF";
  if (str.includes("ZAR") || str.includes("RAND")) return "ZAR";
  if (str.includes("AED")) return "AED";
  if (str.includes("SAR")) return "SAR";
  if (str.includes("BRL")) return "BRL";
  if (str.length === 3) return str;
  const m = str.match(/\b([A-Z]{3})\b/);
  return m ? m[1] : "USD";
}

export function getCurrencyCode(currency = "USD") {
  return extractCurrencyCode(currency);
}

export function getCurrencySymbol(currency = "USD") {
  const code = extractCurrencyCode(currency);
  return CURRENCY_SYMBOLS[code] || "$";
}

export function getRate(currency = "USD") {
  const code = extractCurrencyCode(currency);
  return DEFAULT_RATES[code] || 1;
}

export function convertAmount(amountInUSD, currency = "USD") {
  const num = parseFloat(amountInUSD) || 0;
  const code = extractCurrencyCode(currency);
  const rate = getRate(currency);
  if (code === "INR") return Math.round(num * rate);
  const dec = (code === "JPY" || code === "VND" || code === "IDR" || code === "KRW") ? 0 : 2;
  return Number((num * rate).toFixed(dec));
}

export function formatCurrency(amountInUSD, currency = "USD") {
  const num = parseFloat(amountInUSD) || 0;
  const code = extractCurrencyCode(currency);
  const symbol = getCurrencySymbol(currency);
  const rate = getRate(currency);
  const converted = num * rate;
  const dec = (code === "JPY" || code === "VND" || code === "IDR" || code === "KRW") ? 0 : 2;
  const formatted = converted.toLocaleString("en-US", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec
  });
  return `${symbol}${formatted}`;
}

export function toUSD(localAmount, currency = "USD") {
  const num = parseFloat(String(localAmount).replace(/,/g, "")) || 0;
  const rate = getRate(currency);
  return num / rate;
}

export function formatAmountWithCode(amountInUSD, currency = "USD") {
  const code = extractCurrencyCode(currency);
  const formatted = formatCurrency(amountInUSD, currency);
  return `${formatted} ${code}`;
}

export function formatAmountWithUSD(amountInUSD, currency = "USD") {
  return formatCurrency(amountInUSD, currency);
}

export const formatAmount = formatCurrency;
export const convertCurrency = formatCurrency;
export const extractCode = extractCurrencyCode;
