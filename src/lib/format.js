const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Always UK time, so visitors in other timezones see when a photo was really
// taken rather than that moment on their own clock.
const UK = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric',
  month: 'numeric',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const parts = (iso) =>
  Object.fromEntries(UK.formatToParts(new Date(iso)).map((p) => [p.type, p.value]));

export function fmtDate(iso) {
  const { day, month, year } = parts(iso);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function fmtTime(iso) {
  const { hour, minute } = parts(iso);
  return `${hour}:${minute}`;
}
