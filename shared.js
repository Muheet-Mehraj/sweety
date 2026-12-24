export const slots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];
export const today = () => new Date().toISOString().slice(0, 10);
export function validDay(day) {
  return (
    typeof day === "string" &&
    /^[1-9]\d{3}-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().startsWith(day)
  );
}
export function reports(rows, day) {
  const first = day.slice(0, 8) + "01";
  function stats(list) {
    const values = list.map((r) => r.value);
    return values.length
      ? {
          highest: Math.max(...values),
          lowest: Math.min(...values),
          average: (values.reduce((a, b) => a + b, 0) / values.length).toFixed(
            1,
          ),
          count: list.length,
        }
      : null;
  }
  return {
    daily: stats(rows.filter((r) => r.day === day)),
    month: stats(rows.filter((r) => r.day >= first)),
    previous: stats(rows.filter((r) => r.day < first)),
  };
}
