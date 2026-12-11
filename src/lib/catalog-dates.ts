const dayMs = 86_400_000;
const offsetMs = 7 * 3_600_000;

export function wibMinute(date: Date) {
  return new Date(date.getTime() + offsetMs).toISOString().slice(0, 16);
}

export function parseWibMinute(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+07:00`);
  return Number.isFinite(+date) && wibMinute(date) === value ? date : null;
}

export function monthWindow(month: string) {
  const from = parseWibMinute(`${month}-01T00:00`);
  if (!from) throw new RangeError("Bulan tidak valid.");
  const localEnd = new Date(+from + offsetMs);
  localEnd.setUTCMonth(localEnd.getUTCMonth() + 1);
  const to = new Date(+localEnd - offsetMs);
  const days = Array.from(
    { length: (+to - +from) / dayMs },
    (_, index) => new Date(+from + index * dayMs),
  );
  return {
    from,
    to,
    days,
    nextMonth: month === "9999-12" ? null : wibMinute(to).slice(0, 7),
    previousMonth:
      month === "0000-01"
        ? null
        : wibMinute(new Date(+from - dayMs)).slice(0, 7),
  };
}
