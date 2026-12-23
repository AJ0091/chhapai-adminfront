const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const moneyFmt = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

export const fmtDate = (v) => (v ? dateFmt.format(new Date(v)) : "—");
export const fmtDateTime = (v) => (v ? dateTimeFmt.format(new Date(v)) : "—");
export const fmtMoney = (v) => (v === null || v === undefined || v === "" ? "—" : moneyFmt.format(Number(v)));
export const titleCase = (s) =>
  s
    ? String(s)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : "";
