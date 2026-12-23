"use client";

import { useEffect, useMemo, useState } from "react";
import {
  RefreshCw,
  Phone,
  CalendarClock,
  Inbox,
  Undo2,
  PauseCircle,
  Truck,
  Paperclip,
} from "lucide-react";
import { useApi } from "@/lib/useApi";
import { fmtDateTime } from "@/lib/format";
import { dueInfo, fmtDay, fmtTime } from "@/lib/status";
import { useAuth } from "@/components/AuthProvider";
import TaskActions, { TaskFiles } from "@/components/TaskActions";
import {
  Button,
  Card,
  PageHeader,
  ErrorAlert,
  Badge,
  EmptyState,
  Spinner,
  cx,
} from "@/components/ui";

function TaskCard({ t, onChanged }) {
  const due = dueInfo(t.delivery_date);
  const [showFiles, setShowFiles] = useState(false);
  return (
    <div
      className={cx(
        "rounded-xl border bg-white p-4 shadow-xs",
        t.task_status === "on_hold"
          ? "border-red-200"
          : due?.color === "red"
            ? "border-red-200"
            : "border-slate-200",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-brand-950 px-2 py-0.5 text-xs font-semibold text-gold-300">
            {t.pr_no}
          </span>
          <Badge color="blue">{t.station_name}</Badge>
          <span className="text-xs text-slate-400">
            Step {t.sequence} of {t.total_steps}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {t.mode === "outsource" && (
            <Badge color="purple">
              <Truck className="h-3 w-3" /> With vendor {t.vendor_code}
            </Badge>
          )}
          {t.step_status === "in_progress" && t.mode !== "outsource" && (
            <Badge color="green">Working</Badge>
          )}
          {t.task_status === "on_hold" && (
            <Badge color="red">
              <PauseCircle className="h-3 w-3" /> On hold
            </Badge>
          )}
          {t.is_reversed ? (
            <Badge color="amber">
              <Undo2 className="h-3 w-3" /> Sent back
            </Badge>
          ) : null}
          {t.in_shared_queue ? (
            <Badge>Station queue</Badge>
          ) : (
            <Badge color="green">Assigned to you</Badge>
          )}
        </div>
      </div>
      <p className="mt-3 text-base font-semibold text-slate-900">
        {t.product_name}
      </p>
      <p className="text-sm text-slate-600">
        Qty {t.qty} {t.unit}
      </p>
      {t.specs && (
        <p className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
          {t.specs}
        </p>
      )}
      {t.task_status === "on_hold" && t.hold_reason && (
        <p className="mt-2 text-sm text-red-600">Hold: {t.hold_reason}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-sm text-slate-600">
        <span className="font-medium text-slate-800">{t.client_name}</span>
        <a
          href={`tel:${t.client_mobile}`}
          className="inline-flex items-center gap-1 text-brand-700 hover:underline"
        >
          <Phone className="h-3.5 w-3.5" /> {t.client_mobile}
        </a>
        <span className="inline-flex items-center gap-1">
          <CalendarClock className="h-3.5 w-3.5 text-slate-400" />{" "}
          {fmtDay(t.delivery_date)}{" "}
          {t.delivery_time && fmtTime(t.delivery_time)}
        </span>
        {due && <Badge color={due.color}>{due.label}</Badge>}
        <span className="ml-auto text-xs text-slate-400">
          Received {fmtDateTime(t.arrived_at)}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowFiles((v) => !v)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
        >
          <Paperclip className="h-4 w-4" /> Files ({t.attachment_count}){" "}
          {showFiles ? "▲" : "▼"}
        </button>
        <TaskActions
          asWorker
          onChanged={onChanged}
          task={{
            task_id: t.task_id,
            task_status: t.task_status,
            step_status: t.step_status,
            mode: t.mode,
            is_first: Number(t.sequence) === 1,
            is_reversed: !!t.is_reversed,
          }}
        />
      </div>
      {showFiles && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3">
          <TaskFiles taskId={t.task_id} />
        </div>
      )}
    </div>
  );
}

export default function MyTasksPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/tasks/my");
  const [filter, setFilter] = useState("all");

  // keep the list fresh while the page is open
  useEffect(() => {
    const t = setInterval(reload, 30000);
    return () => clearInterval(t);
  }, [reload]);

  const counts = useMemo(() => {
    const c = { all: 0, overdue: 0, today: 0, hold: 0, reversed: 0 };
    for (const t of data ?? []) {
      c.all++;
      const due = dueInfo(t.delivery_date);
      if (due?.color === "red") c.overdue++;
      if (due?.label === "Today") c.today++;
      if (t.task_status === "on_hold") c.hold++;
      if (t.is_reversed) c.reversed++;
    }
    return c;
  }, [data]);

  const visible = (data ?? []).filter((t) => {
    const due = dueInfo(t.delivery_date);
    if (filter === "overdue") return due?.color === "red";
    if (filter === "today") return due?.label === "Today";
    if (filter === "hold") return t.task_status === "on_hold";
    if (filter === "reversed") return !!t.is_reversed;
    return true;
  });

  const tabs = [
    ["all", "All pending"],
    ["today", "Due today"],
    ["overdue", "Overdue"],
    ["reversed", "Sent back"],
    ["hold", "On hold"],
  ];

  return (
    <>
      <PageHeader
        title="My Tasks"
        description={`Work waiting for ${user.name} at your stations, earliest delivery first.`}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={reload}
            loading={loading && !!data}
          >
            Refresh
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={cx(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium",
              filter === key
                ? "border-brand-600 bg-brand-600 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:border-brand-400",
            )}
          >
            {label}
            <span
              className={cx(
                "rounded-full px-1.5 text-xs",
                filter === key ? "bg-white/20" : "bg-slate-100 text-slate-600",
              )}
            >
              {counts[key]}
            </span>
          </button>
        ))}
      </div>
      <ErrorAlert message={error} />
      {loading && !data ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : visible.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {visible.map((t) => (
            <TaskCard key={t.step_id} t={t} onChanged={reload} />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Inbox}
            title={
              filter === "all" ? "No pending work" : "Nothing in this list"
            }
            description={
              filter === "all"
                ? "New jobs for your stations will appear here automatically."
                : undefined
            }
          />
        </Card>
      )}
    </>
  );
}
