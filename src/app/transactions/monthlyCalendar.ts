const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const isValidIsoCalendarDate = (value: unknown): value is string => {
  const raw = String(value ?? "").trim();
  if (!ISO_DATE_REGEX.test(raw)) return false;

  const [year, month, day] = raw.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1) return false;

  const lastDay = new Date(year, month, 0).getDate();
  return day <= lastDay;
};

/**
 * Avanca meses preservando o dia original sempre que ele existe.
 * Quando o mes de destino nao possui esse dia, usa o ultimo dia valido.
 *
 * Ex.: 2026-10-31 -> 2026-11-30 -> 2026-12-31.
 */
export function addMonthsClamped(
  isoDate: string,
  monthsToAdd: number
): string {
  const raw = String(isoDate ?? "").trim();
  if (!isValidIsoCalendarDate(raw)) return "";

  const [year, month, day] = raw.split("-").map(Number);
  const offset = Number.isFinite(Number(monthsToAdd))
    ? Math.trunc(Number(monthsToAdd))
    : 0;
  const absoluteMonth = year * 12 + (month - 1) + offset;
  const targetYear = Math.floor(absoluteMonth / 12);
  const targetMonthIndex = ((absoluteMonth % 12) + 12) % 12;
  const lastDay = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const targetDay = Math.min(day, lastDay);

  return `${targetYear}-${String(targetMonthIndex + 1).padStart(2, "0")}-${String(
    targetDay
  ).padStart(2, "0")}`;
}

export function buildMonthlyCalendar(
  originIsoDate: string,
  totalMonths: number
): string[] {
  const count = Math.max(0, Math.trunc(Number(totalMonths) || 0));
  return Array.from({ length: count }, (_, index) =>
    addMonthsClamped(originIsoDate, index)
  ).filter(Boolean);
}
