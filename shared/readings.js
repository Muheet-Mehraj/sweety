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
