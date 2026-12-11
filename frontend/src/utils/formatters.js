export function formatCurrency(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Number(amount || 0));
}

export function formatDateTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function hasEventStarted(isoString) {
  if (!isoString) return false;
  return new Date(isoString).getTime() <= Date.now();
}

export function toDatetimeLocalValue(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

const CATEGORY_STYLES = {
  concert: "bg-violet-100 text-violet-800 border-violet-200",
  conference: "bg-sky-100 text-sky-800 border-sky-200",
  sports: "bg-emerald-100 text-emerald-800 border-emerald-200",
  theatre: "bg-amber-100 text-amber-800 border-amber-200",
};

export function getCategoryStyle(category) {
  const key = String(category || "").trim().toLowerCase();
  return CATEGORY_STYLES[key] || "bg-slate-100 text-slate-700 border-slate-200";
}
