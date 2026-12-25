/** Form rules. No DOM here, so they can be tested on their own. */

export const isIndia = (country: string) => country.trim().toLowerCase() === 'india';

/**
 * Reduce whatever was typed or pasted to a clean number. Indian numbers lose a
 * leading +91 or 0 and stop at 10 digits. Others may have up to 15 (ITU E.164).
 */
export function cleanMobile(value: string, india: boolean): string {
  let digits = value.replace(/\D/g, '');
  if (!india) return digits.slice(0, 15);
  if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length > 10 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function mobileError(value: string, india: boolean): string {
  if (!value) return 'Enter your mobile number.';
  if (india) return /^[6-9]\d{9}$/.test(value) ? '' : 'Enter a 10-digit Indian mobile number, starting with 6, 7, 8 or 9.';
  return /^\d{7,15}$/.test(value) ? '' : 'Enter the full number with its country code, using digits only.';
}

export function emailError(value: string): string {
  if (!value) return 'Enter your email address.';
  return /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(value) ? '' : 'Enter an email address like name@example.com.';
}

export type Entry = [label: string, value: string];

export const toMessage = (heading: string, entries: Entry[]) =>
  [heading, '', ...entries.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`)].join('\n');
