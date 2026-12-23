"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Phone,
  MapPin,
  Truck,
  CalendarClock,
  Pencil,
  Ban,
  History,
  ChevronRight,
  User,
  Paperclip,
} from "lucide-react";
import { api } from "@/lib/api";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import {
  PR_STATUS,
  TASK_STATUS,
  STEP_STATUS,
  ACTIVITY_LABEL,
  DELIVERY_EVENT,
  dueInfo,
  fmtDay,
  fmtTime,
} from "@/lib/status";
import { useAuth, RequirePermission } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import TaskActions, { TaskFiles } from "@/components/TaskActions";
import {
  Button,
  Card,
  PageHeader,
  PageLoader,
  ErrorAlert,
  Badge,
  Modal,
  Input,
  Textarea,
  Select,
  cx,
} from "@/components/ui";

const mapUrl = (pr) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([pr.delivery_address, pr.delivery_city, pr.delivery_pincode].filter(Boolean).join(", "))}`;

function StepTrack({ task }) {
  return (
    <div className="flex flex-wrap items-center gap-y-2">
      {task.steps.map((s, i) => {
        const st = STEP_STATUS[s.status];
        const current =
          s.id === task.current_step_id &&
          !["completed", "cancelled"].includes(task.status);
        return (
          <Fragment key={s.id}>
            <div
              className={cx(
                "rounded-lg border px-2.5 py-1.5 text-xs",
                st.chip,
                current && "ring-2 ring-gold-300 ring-offset-1",
              )}
              title={`${s.station_name}: ${st.label}${s.assigned_user_name ? ` · ${s.assigned_user_name}` : ""}`}
            >
              <div className="flex items-center gap-1.5 font-medium">
                <span className={cx("h-2 w-2 rounded-full", st.dot)} />
                {s.station_name}
              </div>
              {(current || s.status === "done") && (
                <div className="mt-0.5 text-[11px] opacity-80">
                  {s.mode === "outsource" && s.vendor_code
                    ? `Vendor ${s.vendor_code}`
                    : (s.assigned_user_name ?? "Station queue")}
                </div>
              )}
            </div>
            {i < task.steps.length - 1 && (
              <ChevronRight className="mx-0.5 h-3.5 w-3.5 text-slate-300" />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

function ActivityList({ activities }) {
  return (
    <ol className="relative ml-2 space-y-3 border-l border-slate-200 pl-5">
      {activities.map((a) => (
        <li key={a.id} className="relative">
          <span className="absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full border-2 border-white bg-brand-500" />
          <p className="text-sm text-slate-800">
            <span className="font-medium">
              {ACTIVITY_LABEL[a.action] ?? a.action}
            </span>
            {a.from_station && <> from {a.from_station}</>}
            {a.to_station && (
              <>
                {" "}
                {a.action === "created" ? "" : "to "}
                {a.to_station}
              </>
            )}
            {a.to_user && (
              <span className="text-slate-500"> ({a.to_user})</span>
            )}
          </p>
          {a.remarks && (
            <p className="text-sm text-slate-600 italic">“{a.remarks}”</p>
          )}
          <p className="text-xs text-slate-400">
            {fmtDateTime(a.created_at)}
            {a.by_user ? ` · by ${a.by_user}` : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}

function EditDeliveryModal({ pr, onClose, onSaved }) {
  const { toast } = useFeedback();
  const [methods, setMethods] = useState([]);
  const [v, setV] = useState({
    delivery_method_id: String(pr.delivery_method_id),
    destination_city: pr.destination_city ?? "",
    delivery_date: pr.delivery_date,
    delivery_time: pr.delivery_time ?? "",
    delivery_address: pr.delivery_address ?? "",
    delivery_city: pr.delivery_city ?? "",
    delivery_pincode: pr.delivery_pincode ?? "",
    remarks: pr.remarks ?? "",
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/prs/form-options")
      .then((res) => setMethods(res.data.delivery_methods))
      .catch(() =>
        setMethods([
          {
            id: pr.delivery_method_id,
            name: pr.delivery_method,
            requires_city: pr.requires_city,
          },
        ]),
      );
  }, [pr]);

  const method = methods.find((m) => String(m.id) === v.delivery_method_id);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setError("");
    try {
      await api.put(`/prs/${pr.id}`, v);
      toast("Delivery details updated");
      onSaved();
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
      title={`Edit delivery · ${pr.pr_no}`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="pr-edit" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="pr-edit" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <ErrorAlert message={error} />
        <Select
          label="Delivery method"
          required
          value={v.delivery_method_id}
          options={methods.map((m) => ({ value: String(m.id), label: m.name }))}
          error={errors.delivery_method_id}
          onChange={set("delivery_method_id")}
        />
        {method?.requires_city ? (
          <Input
            label="Destination city"
            required
            value={v.destination_city}
            error={errors.destination_city}
            onChange={set("destination_city")}
          />
        ) : (
          <div />
        )}
        <Input
          label="Delivery date"
          type="date"
          required
          value={v.delivery_date}
          error={errors.delivery_date}
          onChange={set("delivery_date")}
        />
        <Input
          label="Delivery time"
          type="time"
          value={v.delivery_time}
          error={errors.delivery_time}
          onChange={set("delivery_time")}
        />
        <Textarea
          label="Delivery Address"
          className="sm:col-span-2"
          rows={2}
          value={v.delivery_address}
          onChange={set("delivery_address")}
        />
        <Input
          label="City"
          value={v.delivery_city}
          onChange={set("delivery_city")}
        />
        <Input
          label="Pincode"
          value={v.delivery_pincode}
          onChange={set("delivery_pincode")}
        />
        <Textarea
          label="Remarks"
          className="sm:col-span-2"
          rows={2}
          value={v.remarks}
          onChange={set("remarks")}
        />
      </form>
    </Modal>
  );
}

function CancelModal({ pr, onClose, onSaved }) {
  const { toast } = useFeedback();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/prs/${pr.id}/cancel`, { reason });
      toast(`${pr.pr_no} cancelled`);
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={`Cancel ${pr.pr_no}?`}
      description="All its pending work is removed from every station. This cannot be undone."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep PR
          </Button>
          <Button
            variant="danger"
            type="submit"
            form="pr-cancel"
            loading={saving}
          >
            Cancel PR
          </Button>
        </>
      }
    >
      <form id="pr-cancel" onSubmit={submit}>
        <ErrorAlert message={error} />
        <Textarea
          label="Reason"
          required
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </form>
    </Modal>
  );
}

/** Delivery history (assigned, dispatched, failed attempts, delivered). */
function DeliveryTrail({ prId, version }) {
  const [events, setEvents] = useState([]);
  useEffect(() => {
    let alive = true;
    api
      .get(`/delivery/${prId}/events`)
      .then((res) => alive && setEvents(res.data))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [prId, version]);
  if (!events.length) return null;
  return (
    <ul className="mt-2 space-y-1 text-xs text-slate-500">
      {events.map((e) => (
        <li key={e.id}>
          <span className="font-medium text-slate-700">
            {DELIVERY_EVENT[e.action] ?? e.action}
          </span>
          {e.to_user && ` → ${e.to_user}`}
          {e.remarks && ` · ${e.remarks}`} · {e.by_user} ·{" "}
          {fmtDateTime(e.created_at)}
        </li>
      ))}
    </ul>
  );
}

function PrDetailInner({ id }) {
  const { can, user } = useAuth();
  const [pr, setPr] = useState(null);
  const [openFiles, setOpenFiles] = useState({});
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [modal, setModal] = useState(null);
  const [openHistory, setOpenHistory] = useState({});

  useEffect(() => {
    let alive = true;
    api
      .get(`/prs/${id}`)
      .then((res) => alive && setPr(res.data))
      .catch((err) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, [id, version]);

  if (!pr) return error ? <ErrorAlert message={error} /> : <PageLoader />;
  const reload = () => setVersion((x) => x + 1);
  const closed = ["cancelled", "delivered"].includes(pr.status);
  const due = !closed ? dueInfo(pr.delivery_date) : null;

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {pr.pr_no}
            <Badge color={PR_STATUS[pr.status]?.color} className="text-sm">
              {PR_STATUS[pr.status]?.label}
            </Badge>
          </span>
        }
        description={`Created ${fmtDateTime(pr.created_at)}${pr.created_by_name ? ` by ${pr.created_by_name}` : ""}`}
        actions={
          !closed && (
            <>
              {can("pr.edit") && (
                <Button
                  variant="secondary"
                  icon={Pencil}
                  onClick={() => setModal("edit")}
                >
                  Edit delivery
                </Button>
              )}
              {can("pr.cancel") && (
                <Button
                  variant="ghost-danger"
                  icon={Ban}
                  onClick={() => setModal("cancel")}
                >
                  Cancel PR
                </Button>
              )}
            </>
          )
        }
      >
        <Link
          href="/prs"
          className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> Purchase requests
        </Link>
      </PageHeader>

      {pr.status === "cancelled" && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Cancelled on {fmtDateTime(pr.cancelled_at)}. Reason:{" "}
          {pr.cancel_reason}
        </div>
      )}

      <div className="mb-6 grid gap-6 md:grid-cols-2">
        <Card title="Client">
          <div className="space-y-2 text-sm">
            <p className="flex items-center gap-2 font-semibold text-slate-900">
              <User className="h-4 w-4 text-slate-400" /> {pr.client_name}
            </p>
            <a
              href={`tel:${pr.client_mobile}`}
              className="flex items-center gap-2 text-brand-700 hover:underline"
            >
              <Phone className="h-4 w-4 text-slate-400" /> {pr.client_mobile}
            </a>
            {pr.delivery_address ? (
              <a
                href={mapUrl(pr)}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-2 text-slate-700 hover:text-brand-700"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span>
                  {[pr.delivery_address, pr.delivery_city, pr.delivery_pincode]
                    .filter(Boolean)
                    .join(", ")}
                  <span className="ml-1 text-xs text-brand-600">Open map</span>
                </span>
              </a>
            ) : (
              <p className="flex items-center gap-2 text-slate-400">
                <MapPin className="h-4 w-4" /> No delivery address
              </p>
            )}
          </div>
        </Card>
        <Card title="Delivery">
          <div className="space-y-2 text-sm">
            <p className="flex items-center gap-2 text-slate-800">
              <Truck className="h-4 w-4 text-slate-400" /> {pr.delivery_method}
              {pr.destination_city && (
                <span className="text-slate-500">→ {pr.destination_city}</span>
              )}
            </p>
            <p className="flex items-center gap-2 text-slate-800">
              <CalendarClock className="h-4 w-4 text-slate-400" />{" "}
              {fmtDay(pr.delivery_date)}{" "}
              {pr.delivery_time && fmtTime(pr.delivery_time)}
              {due && <Badge color={due.color}>{due.label}</Badge>}
            </p>
            {pr.remarks && (
              <p className="rounded-md bg-slate-50 px-3 py-2 text-slate-600">
                {pr.remarks}
              </p>
            )}
            <div className="space-y-1 border-t border-slate-100 pt-2 text-slate-600">
              <p>
                Delivery person:{" "}
                <span className="font-medium text-slate-800">
                  {pr.delivery_user_name ?? "Not set"}
                </span>
              </p>
              {pr.dispatched_at && (
                <p>
                  Left at {fmtDateTime(pr.dispatched_at)}
                  {pr.dispatch_ref && ` · ${pr.dispatch_ref}`}
                </p>
              )}
              {pr.delivered_at && (
                <p className="text-emerald-700">
                  Delivered {fmtDateTime(pr.delivered_at)}
                  {pr.received_by && ` · received by ${pr.received_by}`}
                  {pr.delivered_by_name && ` · by ${pr.delivered_by_name}`}
                  {pr.delivery_note && ` · ${pr.delivery_note}`}
                </p>
              )}
              <DeliveryTrail prId={pr.id} version={version} />
            </div>
          </div>
        </Card>
      </div>

      <Card title="Products & progress" bodyClassName="p-0">
        <ul className="divide-y divide-slate-100">
          {pr.items.map((it) => (
            <li key={it.id} className="space-y-3 px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {it.product_name}
                  </p>
                  <p className="text-sm text-slate-600">
                    {it.qty} {it.unit} · {fmtMoney(it.slab_price)} per{" "}
                    {it.slab_per_qty} {it.unit}
                    <span className="text-xs text-slate-400">
                      {" "}
                      (slab from {it.slab_min_qty})
                    </span>
                  </p>
                  {it.specs && (
                    <p className="mt-1 text-sm text-slate-500">{it.specs}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900 tabular-nums">
                    {fmtMoney(it.amount)}
                  </p>
                  {it.task && (
                    <Badge color={TASK_STATUS[it.task.status]?.color}>
                      {TASK_STATUS[it.task.status]?.label}
                    </Badge>
                  )}
                </div>
              </div>
              {it.task && (
                <>
                  <StepTrack task={it.task} />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenHistory((h) => ({ ...h, [it.id]: !h[it.id] }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-700"
                      >
                        <History className="h-3.5 w-3.5" />{" "}
                        {openHistory[it.id] ? "Hide" : "Show"} history (
                        {it.task.activities.length})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenFiles((h) => ({ ...h, [it.id]: !h[it.id] }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-700"
                      >
                        <Paperclip className="h-3.5 w-3.5" />{" "}
                        {openFiles[it.id] ? "Hide" : "Show"} files &amp; vendor
                        mails
                      </button>
                    </div>
                    {(() => {
                      const cur = it.task.steps.find(
                        (st) => st.id === it.task.current_step_id,
                      );
                      if (!cur) return null;
                      return (
                        <TaskActions
                          asWorker={cur.assigned_user_id === user.id}
                          onChanged={reload}
                          task={{
                            task_id: it.task.id,
                            task_status: it.task.status,
                            step_status: cur.status,
                            mode: cur.mode,
                            is_first:
                              cur.sequence === it.task.steps[0]?.sequence,
                            is_reversed: !!it.task.is_reversed,
                            station_type: cur.station_type,
                          }}
                        />
                      );
                    })()}
                  </div>
                  {openFiles[it.id] && (
                    <div className="rounded-lg bg-slate-50 p-3">
                      <TaskFiles taskId={it.task.id} />
                    </div>
                  )}
                  {openHistory[it.id] && (
                    <ActivityList activities={it.task.activities} />
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-5 py-4">
          <span className="text-sm text-slate-500">
            Total (prices locked at PR creation)
          </span>
          <span className="text-xl font-semibold text-brand-950 tabular-nums">
            {fmtMoney(pr.total_amount)}
          </span>
        </div>
      </Card>

      {modal === "edit" && (
        <EditDeliveryModal
          pr={pr}
          onClose={() => setModal(null)}
          onSaved={reload}
        />
      )}
      {modal === "cancel" && (
        <CancelModal pr={pr} onClose={() => setModal(null)} onSaved={reload} />
      )}
    </>
  );
}

export default function PrDetail({ id }) {
  return (
    <RequirePermission perms={["pr.view", "pr.create"]}>
      <PrDetailInner id={id} />
    </RequirePermission>
  );
}
