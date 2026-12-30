/** The calendar day of `now` on this device's clock (what a person writes as today). */
export function localCalendarDate(now = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
