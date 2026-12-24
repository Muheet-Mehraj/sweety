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
