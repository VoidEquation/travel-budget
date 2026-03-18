// 기본 환율: 1 외화 = X KRW (2026-03-17 기준)
export const DEFAULT_RATES_TO_KRW: Record<string, number> = {
  KRW: 1,
  USD: 1490.3,
  JPY: 9.37,
  EUR: 1712.3,
  THB: 46.07,
  VND: 0.057,
  CNY: 216.8,
  GBP: 1984.1,
  TWD: 46.58,
  PHP: 24.94,
};

export const CURRENCIES = [
  { code: 'KRW', name: '원', symbol: '₩' },
  { code: 'USD', name: '달러', symbol: '$' },
  { code: 'JPY', name: '엔', symbol: '¥' },
  { code: 'EUR', name: '유로', symbol: '€' },
  { code: 'THB', name: '바트', symbol: '฿' },
  { code: 'VND', name: '동', symbol: '₫' },
  { code: 'CNY', name: '위안', symbol: '¥' },
  { code: 'GBP', name: '파운드', symbol: '£' },
  { code: 'TWD', name: '대만달러', symbol: 'NT$' },
  { code: 'PHP', name: '페소', symbol: '₱' },
] as const;

export function getCurrencySymbol(code: string): string {
  return CURRENCIES.find((c) => c.code === code)?.symbol ?? code;
}

export function getCurrencyName(code: string): string {
  return CURRENCIES.find((c) => c.code === code)?.name ?? code;
}

/**
 * 환율 조회: 1 [code] = X [baseCurrency]
 * customRates가 있으면 우선 사용, 없으면 기본 환율에서 계산
 */
export function getRate(
  code: string,
  baseCurrency: string,
  customRates?: Record<string, number>,
): number {
  if (code === baseCurrency) return 1;

  // 사용자 커스텀 환율 우선
  if (customRates?.[code] != null) return customRates[code];

  // 기본 환율로 계산: code→KRW / baseCurrency→KRW
  const codeToKRW = DEFAULT_RATES_TO_KRW[code] ?? 1;
  const baseToKRW = DEFAULT_RATES_TO_KRW[baseCurrency] ?? 1;
  return codeToKRW / baseToKRW;
}

/** from 통화의 amount를 to 통화로 변환 */
export function convertCurrency(
  amount: number,
  from: string,
  to: string,
  customRates?: Record<string, number>,
): number {
  if (from === to) return amount;
  const rate = getRate(from, to, customRates);
  return Math.round(amount * rate);
}

export function formatMoney(amount: number, currencyCode: string): string {
  const symbol = getCurrencySymbol(currencyCode);
  return `${symbol}${amount.toLocaleString('ko-KR')}`;
}
