"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  RefreshCw,
  Phone,
  MapPin,
  CalendarClock,
  Truck,
  PackageCheck,
  PackageX,
  PauseCircle,
  Inbox,
  Factory,
  CheckCircle2,
} from "lucide-react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { fmtDateTime } from "@/lib/format";
import { PR_STATUS, dueInfo, fmtDay, fmtTime } from "@/lib/status";
import { RequirePermission, useAuth } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import {
  Button,
  Card,
  PageHeader,
  ErrorAlert,
  Badge,
  EmptyState,
  Spinner,
  Modal,
  Input,
  Textarea,
  cx,
} from "@/components/ui";

const mapUrl = (o) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [o.delivery_address, o.delivery_city, o.delivery_pincode]
      .filter(Boolean)
      .join(", "),
  )}`;

/** One small form modal for dispatch / delivered / not delivered. */
function ActionModal({ order, kind, onClose, onDone }) {
  const { toast } = useFeedback();
  const [form, setForm] = useState({
    dispatch_ref: "",
    received_by: "",
    remarks: "",
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const cfg = {
    dispatch: {
      title: order.requires_city
        ? `Dispatch by ${order.delivery_method}`
        : "Out for delivery",
      button: order.requires_city ? "Dispatched" : "Picked up, leaving now",
      path: "dispatch",
      body: { dispatch_ref: form.dispatch_ref, remarks: form.remarks },
      done: "Marked out for delivery",
    },
    delivered: {
      title: "Mark delivered",
      button: "Delivered",
      path: "delivered",
      body: { received_by: form.received_by, remarks: form.remarks },
      done: `${order.pr_no} delivered`,
    },
    failed: {
      title: "Could not deliver",
      button: "Not delivered",
      path: "failed",
      body: { remarks: form.remarks },
      done: "Order is back in the ready list",
    },
  }[kind];

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setError("");
    try {
      await api.post(`/delivery/${order.id}/${cfg.path}`, cfg.body);
      toast(cfg.done);
      onDone();
      onClose();
    } catch (err) {
      setErrors(err.errors);
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={cfg.title}
      description={`${order.pr_no} · ${order.client_name}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="delivery-form"
            variant={kind === "failed" ? "danger" : "primary"}
            loading={saving}
          >
            {cfg.button}
          </Button>
        </>
      }
    >
      <form id="delivery-form" onSubmit={submit} className="space-y-4">
        <ErrorAlert message={error} />
        {kind === "dispatch" && (
          <Input
            label={
              order.requires_city
                ? `${order.delivery_method} details`
                : "Vehicle / rider details"
            }
            required={!!order.requires_city}
            placeholder={
              order.requires_city
                ? "Bus name & number, or courier docket no."
                : "Optional"
            }
            value={form.dispatch_ref}
            onChange={set("dispatch_ref")}
            error={errors.dispatch_ref}
          />
        )}
        {kind === "delivered" && (
          <Input
            label="Received by"
            required={!!order.requires_delivery_boy}
            placeholder="Name of the person who took the order"
            value={form.received_by}
            onChange={set("received_by")}
            error={errors.received_by}
          />
        )}
        <Textarea
          label={kind === "failed" ? "Reason" : "Note"}
          required={kind === "failed"}
          rows={2}
          placeholder={
            kind === "failed"
              ? "Shop closed, client not reachable, wrong address…"
              : "Optional"
          }
          value={form.remarks}
          onChange={set("remarks")}
          error={errors.remarks}
        />
      </form>
    </Modal>
  );
}

function OrderCard({ o, canAct, onAction }) {
  const { user, can } = useAuth();
  const due = o.status === "delivered" ? null : dueInfo(o.delivery_date);
  const mine =
    canAct && (!o.delivery_user_id || o.delivery_user_id === user.id);
  const held = o.on_hold > 0;
  return (
    <div
      className={cx(
        "flex flex-col rounded-xl border bg-white p-4 shadow-xs",
        held || due?.color === "red"
          ? "border-red-200"
          : o.status === "out_for_delivery"
            ? "border-brand-200"
            : "border-slate-200",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {can("pr.view") ? (
            <Link
              href={`/prs/${o.id}`}
              className="rounded-md bg-brand-950 px-2 py-0.5 text-xs font-semibold text-gold-300 hover:bg-brand-800"
            >
              {o.pr_no}
            </Link>
          ) : (
            <span className="rounded-md bg-brand-950 px-2 py-0.5 text-xs font-semibold text-gold-300">
              {o.pr_no}
            </span>
          )}
          <Badge color={PR_STATUS[o.status]?.color}>
            {PR_STATUS[o.status]?.label}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {held && (
            <Badge color="red">
              <PauseCircle className="h-3 w-3" /> On hold
            </Badge>
          )}
          {due && <Badge color={due.color}>{due.label}</Badge>}
        </div>
      </div>

      <p className="mt-3 text-base font-semibold text-slate-900">
        {o.client_name}
      </p>
      <div className="mt-1 space-y-1.5 text-sm">
        <a
          href={`tel:${o.client_mobile}`}
          className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline"
        >
          <Phone className="h-4 w-4" /> {o.client_mobile}
        </a>
        {o.delivery_address ? (
          <a
            href={mapUrl(o)}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-1.5 text-slate-700 hover:text-brand-700"
          >
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <span>
              {[o.delivery_address, o.delivery_city, o.delivery_pincode]
                .filter(Boolean)
                .join(", ")}
              <span className="ml-1 text-xs text-brand-600">Map</span>
            </span>
          </a>
        ) : (
          <p className="flex items-center gap-1.5 text-slate-400">
            <MapPin className="h-4 w-4" /> No address
          </p>
        )}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <Truck className="h-4 w-4 text-slate-400" /> {o.delivery_method}
            {o.destination_city && (
              <span className="text-slate-500">→ {o.destination_city}</span>
            )}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="h-4 w-4 text-slate-400" />{" "}
            {fmtDay(o.delivery_date)}{" "}
            {o.delivery_time && fmtTime(o.delivery_time)}
          </span>
        </p>
      </div>

      <ul className="mt-3 space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-sm">
        {o.items.map((i, k) => (
          <li key={k} className="flex justify-between gap-3">
            <span className="text-slate-700">{i.product_name}</span>
            <span className="shrink-0 font-medium text-slate-900 tabular-nums">
              {i.qty} {i.unit}
            </span>
          </li>
        ))}
      </ul>
      {o.remarks && (
        <p className="mt-2 text-sm text-slate-500">Note: {o.remarks}</p>
      )}

      <div className="mt-3 space-y-1 text-xs text-slate-500">
        <p>
          Delivery person:{" "}
          <span className="font-medium text-slate-700">
            {o.delivery_user_name ?? "Not set (anyone can take it)"}
          </span>
        </p>
        {o.dispatched_at && (
          <p>
            Left at {fmtDateTime(o.dispatched_at)}
            {o.dispatch_ref && ` · ${o.dispatch_ref}`}
          </p>
        )}
        {o.status === "delivered" && (
          <p className="text-emerald-700">
            <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
            Delivered {fmtDateTime(o.delivered_at)}
            {o.received_by && ` · received by ${o.received_by}`}
            {o.delivered_by_name && ` · by ${o.delivered_by_name}`}
          </p>
        )}
      </div>

      {o.status !== "delivered" && (
        <div className="mt-auto pt-4">
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
            {mine && !held && (
              <>
                {o.status === "out_for_delivery" && (
                  <Button
                    size="sm"
                    variant="ghost-danger"
                    icon={PackageX}
                    onClick={() => onAction(o, "failed")}
                  >
                    Not delivered
                  </Button>
                )}
                {o.status === "ready" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Truck}
                    onClick={() => onAction(o, "dispatch")}
                  >
                    {o.requires_city ? "Dispatch" : "Out for delivery"}
                  </Button>
                )}
                <Button
                  size="sm"
                  icon={PackageCheck}
                  onClick={() => onAction(o, "delivered")}
                >
                  Delivered
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function DeliveryInner() {
  const { data, loading, error, reload } = useApi("/delivery");
  const [when, setWhen] = useState("all");
  const [city, setCity] = useState("");
  const [action, setAction] = useState(null); // { order, kind }
  const canAct = !!data?.can_act;

  useEffect(() => {
    const t = setInterval(reload, 30000);
    return () => clearInterval(t);
  }, [reload]);

  const tabs = [
    ["all", "All pending"],
    ["overdue", "Overdue"],
    ["today", "Today"],
    ["tomorrow", "Tomorrow"],
    ["upcoming", "Upcoming"],
    ["out", "Out for delivery"],
    ["delivered", "Delivered today"],
  ];
  const counts = data
    ? { ...data.counts, delivered: data.counts.delivered_today }
    : {};

  const source =
    when === "delivered" ? (data?.delivered ?? []) : (data?.rows ?? []);
  const visible = source.filter((o) => {
    if (city && (o.city || "No city") !== city) return false;
    if (when === "all" || when === "delivered") return true;
    if (when === "out") return o.status === "out_for_delivery";
    return o.when === when;
  });

  return (
    <>
      <PageHeader
        title="Delivery"
        description="Orders whose every item has reached the delivery station. Earliest delivery first."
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
      <ErrorAlert message={error} />
      {data &&
        (data.in_production.today > 0 || data.in_production.tomorrow > 0) && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-gold-300 bg-gold-50 px-4 py-2.5 text-sm text-gold-800">
            <Factory className="h-4 w-4 shrink-0" />
            Still in production: {data.in_production.today} order(s) due today
            or earlier, {data.in_production.tomorrow} due tomorrow.
          </div>
        )}
      <div className="mb-3 flex flex-wrap gap-2">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setWhen(key)}
            className={cx(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium",
              when === key
                ? "border-brand-600 bg-brand-600 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:border-brand-400",
              key === "overdue" &&
                counts.overdue > 0 &&
                when !== key &&
                "border-red-300 text-red-700",
            )}
          >
            {label}
            <span
              className={cx(
                "rounded-full px-1.5 text-xs",
                when === key ? "bg-white/20" : "bg-slate-100 text-slate-600",
              )}
            >
              {counts[key] ?? 0}
            </span>
          </button>
        ))}
      </div>
      {data?.cities.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-500">City:</span>
          {[{ name: "", n: data.counts.all }, ...data.cities].map((c) => (
            <button
              key={c.name || "all"}
              onClick={() => setCity(c.name)}
              className={cx(
                "rounded-md border px-2.5 py-1",
                city === c.name
                  ? "border-gold-500 bg-gold-100 font-medium text-brand-950"
                  : "border-slate-200 bg-white text-slate-600 hover:border-gold-400",
              )}
            >
              {c.name || "All cities"}{" "}
              <span className="text-xs text-slate-400">{c.n}</span>
            </button>
          ))}
        </div>
      )}
      {loading && !data ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : visible.length ? (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {visible.map((o) => (
            <OrderCard
              key={o.id}
              o={o}
              canAct={canAct}
              onAction={(order, kind) => setAction({ order, kind })}
            />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Inbox}
            title={
              when === "delivered"
                ? "Nothing delivered yet today"
                : "No orders here"
            }
            description={
              when === "all"
                ? "Orders appear here once every item reaches the delivery station."
                : undefined
            }
          />
        </Card>
      )}
      {action && (
        <ActionModal
          order={action.order}
          kind={action.kind}
          onClose={() => setAction(null)}
          onDone={reload}
        />
      )}
    </>
  );
}

export default function DeliveryPage() {
  return (
    <RequirePermission perms={["delivery.view"]}>
      <DeliveryInner />
    </RequirePermission>
  );
}
