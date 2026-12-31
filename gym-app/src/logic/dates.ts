const pad = (n: number) => String(n).padStart(2, '0');

export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function fromIso(text: string): Date {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function monday(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
export const today = () => (new Date().getDay() + 6) % 7;
export const thisWeek = () => iso(monday(new Date()));
export const shortDate = (text: string) => fromIso(text).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
