const DEFAULT_TIMEZONE = process.env.APP_TIMEZONE || "Asia/Jakarta";

const jakartaFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: DEFAULT_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const jakartaDateFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: DEFAULT_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatJakartaDateTime(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return jakartaFormatter.format(value).replace(/\./g, ":");
}

export function formatJakartaDate(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return jakartaDateFormatter.format(value);
}

export function getAppTimezone(): string {
  return DEFAULT_TIMEZONE;
}
