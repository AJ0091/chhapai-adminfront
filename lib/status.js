export const PR_STATUS = {
  open: { label: "Open", color: "blue" },
  in_progress: { label: "In progress", color: "amber" },
  ready: { label: "Ready for delivery", color: "purple" },
  out_for_delivery: { label: "Out for delivery", color: "blue" },
  delivered: { label: "Delivered", color: "green" },
  cancelled: { label: "Cancelled", color: "red" },
};

export const TASK_STATUS = {
  pending: { label: "Pending", color: "amber" },
  in_progress: { label: "In progress", color: "blue" },
  on_hold: { label: "On hold", color: "red" },
  completed: { label: "Completed", color: "green" },
  cancelled: { label: "Cancelled", color: "gray" },
};

export const STEP_STATUS = {
  waiting: {
    label: "Waiting",
    dot: "bg-slate-300",
    chip: "border-slate-200 bg-white text-slate-500",
  },
  pending: {
    label: "In queue",
    dot: "bg-gold-400",
    chip: "border-gold-300 bg-gold-50 text-gold-700",
  },
  in_progress: {
    label: "Working",
    dot: "bg-brand-500",
    chip: "border-brand-300 bg-brand-50 text-brand-700",
  },
  done: {
    label: "Done",
    dot: "bg-emerald-500",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  skipped: {
    label: "Skipped",
    dot: "bg-slate-300",
    chip: "border-slate-200 bg-slate-50 text-slate-400 line-through",
  },
};

export const ACTIVITY_LABEL = {
  created: "PR created, sent to",
  forwarded: "Forwarded",
  outsourced: "Outsourced",
  received: "Received from vendor",
  reversed: "Sent back",
  correction_requested: "Correction requested",
  reassigned: "Reassigned",
  held: "Put on hold",
  resumed: "Resumed",
  started: "Started",
  completed: "Completed",
  cancelled: "Cancelled",
  delivered: "Delivered",
};

export const DELIVERY_EVENT = {
  assigned: "Delivery person set",
  dispatched: "Out for delivery",
  delivered: "Delivered",
  failed: "Not delivered",
};

/** "Today", "Tomorrow", "Overdue" etc. for a YYYY-MM-DD date string, using the browser's local date. */
export function dueInfo(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const [y, m, d] = dateStr.split("-").map(Number);
  const diff = Math.round((Date.UTC(y, m - 1, d) - t) / 86400000);
  if (diff < 0) return { label: `Overdue ${-diff}d`, color: "red" };
  if (diff === 0) return { label: "Today", color: "amber" };
  if (diff === 1) return { label: "Tomorrow", color: "blue" };
  return { label: `In ${diff} days`, color: "gray" };
}

export function fmtDay(dateStr) {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

export function fmtTime(t) {
  if (!t) return "";
  const [h, mi] = t.split(":").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2000, 0, 1, h, mi));
}
