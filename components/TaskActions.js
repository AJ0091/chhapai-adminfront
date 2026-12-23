"use client";

import { useEffect, useRef, useState } from "react";
import {
  Send,
  Undo2,
  UserCog,
  PauseCircle,
  PlayCircle,
  Play,
  PackageCheck,
  Building2,
  Handshake,
  Paperclip,
  Upload,
  Link2,
  CheckCircle2,
  AlertTriangle,
  Mail,
  RotateCw,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { useAuth } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import {
  Button,
  Modal,
  Select,
  Textarea,
  Input,
  ErrorAlert,
  Spinner,
  Badge,
  cx,
} from "@/components/ui";

const fmtSize = (b) =>
  b >= 1048576
    ? `${(b / 1048576).toFixed(1)} MB`
    : `${Math.max(1, Math.round(b / 1024))} KB`;

function useTaskContext(taskId, open) {
  const [ctx, setCtx] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    api
      .get(`/tasks/${taskId}`)
      .then((res) => alive && setCtx(res.data))
      .catch((err) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, [taskId, open, version]);
  return { ctx, error, reload: () => setVersion((v) => v + 1) };
}

function Loading({ error }) {
  return error ? (
    <ErrorAlert message={error} />
  ) : (
    <div className="flex justify-center py-10">
      <Spinner />
    </div>
  );
}

/** Files of the task: list with download links, checkboxes to pick, and an uploader. */
function FilePicker({ taskId, files, onUploaded, isSelected, onToggle }) {
  const input = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function onPick(e) {
    const list = [...e.target.files];
    e.target.value = "";
    if (!list.length) return;
    const fd = new FormData();
    list.forEach((f) => fd.append("files", f));
    setUploading(true);
    setError("");
    try {
      const res = await api.upload(`/tasks/${taskId}/attachments`, fd);
      onUploaded(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <ErrorAlert message={error} />
      {files.length > 0 && (
        <ul className="mb-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {files.map((f) => (
            <li
              key={f.id}
              className="flex items-center gap-3 px-3 py-2 text-sm"
            >
              {onToggle && (
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-brand-600"
                  checked={isSelected(f.id)}
                  onChange={() => onToggle(f.id)}
                  aria-label={`Include ${f.original_name}`}
                />
              )}
              <Paperclip className="h-4 w-4 shrink-0 text-slate-400" />
              <a
                href={`/api/tasks/attachments/${f.id}/download`}
                className="flex-1 truncate text-brand-700 hover:underline"
              >
                {f.original_name}
              </a>
              <span className="text-xs text-slate-500">
                {fmtSize(Number(f.size_bytes))}
              </span>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        multiple
        className="hidden"
        onChange={onPick}
      />
      <Button
        type="button"
        variant="secondary"
        size="sm"
        icon={Upload}
        loading={uploading}
        onClick={() => input.current?.click()}
      >
        Upload files
      </Button>
      <span className="ml-2 text-xs text-slate-500">
        PDF, CDR, AI, PSD, JPG, PNG, ZIP…
      </span>
    </div>
  );
}

function ForwardModal({ taskId, onClose, onDone }) {
  const { toast } = useFeedback();
  const { ctx, error: loadError } = useTaskContext(taskId, true);
  const [mode, setMode] = useState("inhouse");
  const [nextUser, setNextUser] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [vendors, setVendors] = useState([]);
  const [upto, setUpto] = useState(0); // how many outsourceable stations the vendor does
  const [uploaded, setUploaded] = useState([]);
  const [unticked, setUnticked] = useState(new Set());
  const [driveLink, setDriveLink] = useState("");
  const [remarks, setRemarks] = useState("");
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (mode !== "outsource" || vendors.length) return;
    api
      .get("/tasks/vendor-codes")
      .then((res) => setVendors(res.data))
      .catch(() => {});
  }, [mode, vendors.length]);

  if (!ctx)
    return (
      <Modal open onClose={onClose} title="Forward job">
        <Loading error={loadError} />
      </Modal>
    );

  const files = [
    ...ctx.attachments,
    ...uploaded.filter((u) => !ctx.attachments.some((a) => a.id === u.id)),
  ];
  const selected = new Set(
    files.filter((f) => !unticked.has(f.id)).map((f) => f.id),
  );
  const toggle = (id) =>
    setUnticked((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  const receiving = ctx.current?.mode === "outsource";
  const isLast = !ctx.next;
  const canOutsource = !receiving && !isLast && ctx.next.allows_outsource;
  const selectedSize = files
    .filter((f) => selected.has(f.id))
    .reduce((s, f) => s + Number(f.size_bytes), 0);
  const tooBig = selectedSize > ctx.attachment_limit_mb * 1048576;

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setError("");
    const body =
      mode === "outsource" && canOutsource
        ? {
            mode: "outsource",
            vendor_id: vendorId,
            outsource_step_ids: ctx.outsourceable
              .slice(0, upto + 1)
              .map((s) => s.id),
            attachment_ids: [...selected],
            drive_link: driveLink,
            remarks,
          }
        : { mode: "inhouse", next_user_id: nextUser || null, remarks };
    try {
      const res = await api.post(`/tasks/${taskId}/forward`, body);
      const mail = res.data.email;
      if (res.data.completed) toast("Job completed");
      else if (mail?.status === "sent")
        toast("Sent to vendor. Email delivered.");
      else if (mail)
        toast(
          `Marked as outsourced, but the email was not sent (${mail.status.replace("_", " ")}).`,
          "error",
        );
      else toast(`Forwarded to ${ctx.next.station_name}`);
      onDone();
      onClose();
    } catch (err) {
      setErrors(err.errors);
      setError(err.message);
      setSaving(false);
    }
  }

  const title = isLast
    ? "Mark job complete"
    : receiving
      ? `Received from vendor ${ctx.current.vendor_code}`
      : `Forward to ${ctx.next.station_name}`;

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={title}
      description={`${ctx.pr_no} · ${ctx.product_name} · ${ctx.qty} ${ctx.unit}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="fwd-form"
            loading={saving}
            icon={isLast ? PackageCheck : Send}
          >
            {isLast
              ? "Complete"
              : mode === "outsource" && canOutsource
                ? "Send to vendor"
                : "Forward"}
          </Button>
        </>
      }
    >
      <form id="fwd-form" onSubmit={submit} className="space-y-5">
        <ErrorAlert message={error} />
        {receiving && (
          <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Confirm the vendor has returned the work for{" "}
            {ctx.current.batch_size > 1
              ? `${ctx.current.batch_size} stations`
              : ctx.current.station_name}
            .{ctx.next && <> It moves on to {ctx.next.station_name}.</>}
          </p>
        )}

        {canOutsource && (
          <div className="grid grid-cols-2 gap-3">
            {[
              [
                "inhouse",
                "In-house",
                "Our own staff does the next work",
                Building2,
              ],
              [
                "outsource",
                "Outsource",
                "Send the job to an outside vendor",
                Handshake,
              ],
            ].map(([key, label, hint, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={cx(
                  "rounded-xl border-2 p-4 text-left transition-colors",
                  mode === key
                    ? "border-brand-600 bg-brand-50"
                    : "border-slate-200 hover:border-brand-300",
                )}
              >
                <Icon
                  className={cx(
                    "mb-2 h-5 w-5",
                    mode === key ? "text-brand-600" : "text-slate-400",
                  )}
                />
                <p className="font-semibold text-slate-900">{label}</p>
                <p className="text-xs text-slate-500">{hint}</p>
              </button>
            ))}
          </div>
        )}

        {!isLast && (mode === "inhouse" || !canOutsource) && (
          <Select
            label={
              ctx.next.station_type === "delivery"
                ? "Who delivers it?"
                : `Who at ${ctx.next.station_name}?`
            }
            value={nextUser}
            error={errors.next_user_id}
            placeholder={
              ctx.next.staff.length
                ? "Automatic (default person, or the station queue)"
                : "Station queue (no staff assigned yet)"
            }
            options={ctx.next.staff.map((u) => ({
              value: String(u.id),
              label: u.name,
            }))}
            onChange={(e) => setNextUser(e.target.value)}
            hint={
              ctx.next.station_type === "delivery"
                ? "The order shows on the Delivery page once every item is there"
                : "Leave automatic to follow the product's flow"
            }
          />
        )}

        {mode === "outsource" && canOutsource && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Vendor code"
                required
                value={vendorId}
                error={errors.vendor_id}
                placeholder="Choose vendor…"
                options={vendors.map((v) => ({
                  value: String(v.id),
                  label: v.code,
                }))}
                onChange={(e) => setVendorId(e.target.value)}
              />
              <Select
                label="Vendor will do"
                value={String(upto)}
                options={ctx.outsourceable.map((s, i) => ({
                  value: String(i),
                  label: ctx.outsourceable
                    .slice(0, i + 1)
                    .map((x) => x.station_name)
                    .join(" + "),
                }))}
                onChange={(e) => setUpto(Number(e.target.value))}
              />
            </div>
            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-700">
                Job files
              </p>
              <FilePicker
                taskId={taskId}
                files={files}
                onUploaded={(list) => setUploaded((u) => [...u, ...list])}
                isSelected={(id) => selected.has(id)}
                onToggle={toggle}
              />
              {selected.size > 0 && (
                <p
                  className={cx(
                    "mt-2 text-xs",
                    tooBig ? "text-red-600" : "text-slate-500",
                  )}
                >
                  {tooBig ? (
                    <>
                      <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                      {fmtSize(selectedSize)} is above the{" "}
                      {ctx.attachment_limit_mb} MB email limit. Upload the files
                      to Google Drive and paste the link below.
                    </>
                  ) : (
                    `${fmtSize(selectedSize)} will be attached to the email`
                  )}
                </p>
              )}
            </div>
            <Input
              label="Google Drive link"
              type="url"
              placeholder="https://drive.google.com/…"
              required={tooBig || selected.size === 0}
              value={driveLink}
              error={errors.drive_link}
              hint="Needed when files are large or not uploaded here"
              onChange={(e) => setDriveLink(e.target.value)}
            />
            {!ctx.mail_configured && (
              <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <Mail className="mt-0.5 h-4 w-4 shrink-0" /> Email is not set up
                yet. The job will be marked as outsourced and the email can be
                sent later from the PR page.
              </p>
            )}
          </>
        )}

        <Textarea
          label="Remarks"
          rows={2}
          value={remarks}
          error={errors.remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </form>
    </Modal>
  );
}

function ReverseModal({ taskId, onClose, onDone }) {
  const { toast } = useFeedback();
  const { ctx, error: loadError } = useTaskContext(taskId, true);
  const [target, setTarget] = useState("");
  const [type, setType] = useState("correction");
  const [remarks, setRemarks] = useState("");
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/tasks/${taskId}/reverse`, {
        to_step_id: target,
        type,
        remarks,
      });
      toast("Job sent back");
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
      title="Send back"
      description={ctx ? `${ctx.pr_no} · ${ctx.product_name}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="rev-form"
            variant="danger"
            icon={Undo2}
            loading={saving}
            disabled={!ctx?.previous.length}
          >
            Send back
          </Button>
        </>
      }
    >
      {!ctx ? (
        <Loading error={loadError} />
      ) : !ctx.previous.length ? (
        <p className="text-sm text-slate-600">
          This is the first station, there is nowhere to send it back to.
        </p>
      ) : (
        <form id="rev-form" onSubmit={submit} className="space-y-4">
          <ErrorAlert message={error} />
          <div className="grid grid-cols-2 gap-2">
            {[
              ["correction", "Request correction"],
              ["reverse", "Send back"],
            ].map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setType(k)}
                className={cx(
                  "rounded-lg border px-3 py-2 text-sm font-medium",
                  type === k
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "border-slate-300 text-slate-600",
                )}
              >
                {l}
              </button>
            ))}
          </div>
          <Select
            label="To station"
            required
            value={target}
            error={errors.to_step_id}
            placeholder="Choose station…"
            options={[...ctx.previous]
              .reverse()
              .map((s) => ({ value: String(s.id), label: s.station_name }))}
            onChange={(e) => setTarget(e.target.value)}
          />
          <Textarea
            label="What needs to change?"
            required
            rows={3}
            value={remarks}
            error={errors.remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
          <p className="text-xs text-slate-500">
            The job leaves your list and appears in that station&apos;s pending
            work, marked “Sent back”.
          </p>
        </form>
      )}
    </Modal>
  );
}

function ReassignModal({ taskId, onClose, onDone }) {
  const { toast } = useFeedback();
  const { ctx, error: loadError } = useTaskContext(taskId, true);
  const [userId, setUserId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/tasks/${taskId}/reassign`, {
        user_id: userId || null,
        remarks,
      });
      toast("Job handed over");
      onDone();
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }
  const currentStep = ctx?.steps.find((s) => s.id === ctx.current?.id);
  return (
    <Modal
      open
      onClose={onClose}
      title={
        ctx?.current ? `Hand over · ${ctx.current.station_name}` : "Hand over"
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="reassign-form"
            loading={saving}
            disabled={!ctx}
          >
            Hand over
          </Button>
        </>
      }
    >
      {!ctx ? (
        <Loading error={loadError} />
      ) : (
        <form id="reassign-form" onSubmit={submit} className="space-y-4">
          <ErrorAlert message={error} />
          <p className="text-sm text-slate-600">
            Now with:{" "}
            <span className="font-medium text-slate-900">
              {currentStep?.assigned_user_name ?? "Station queue"}
            </span>
          </p>
          <Select
            label="Give to"
            value={userId}
            placeholder="Station queue (anyone at the station)"
            options={ctx.current_staff.map((u) => ({
              value: String(u.id),
              label: u.name,
            }))}
            onChange={(e) => setUserId(e.target.value)}
          />
          <Textarea
            label="Reason"
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </form>
      )}
    </Modal>
  );
}

function HoldModal({ taskId, resume, onClose, onDone }) {
  const { toast } = useFeedback();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(
        `/tasks/${taskId}/${resume ? "resume" : "hold"}`,
        resume ? { remarks: text } : { reason: text },
      );
      toast(resume ? "Job resumed" : "Job put on hold");
      onDone();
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
      title={resume ? "Resume job" : "Put job on hold"}
      description={
        resume
          ? undefined
          : "Nobody can forward or send it back until it is resumed."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="hold-form"
            variant={resume ? "primary" : "danger"}
            loading={saving}
          >
            {resume ? "Resume" : "Hold"}
          </Button>
        </>
      }
    >
      <form id="hold-form" onSubmit={submit}>
        <ErrorAlert message={error} />
        <Textarea
          label={resume ? "Note" : "Reason"}
          required={!resume}
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </form>
    </Modal>
  );
}

/** Files and vendor emails of a task, with resend for unsent emails. */
export function TaskFiles({ taskId }) {
  const { can } = useAuth();
  const { toast } = useFeedback();
  const { ctx, error, reload } = useTaskContext(taskId, true);
  const [uploaded, setUploaded] = useState([]);
  if (!ctx) return <Loading error={error} />;
  const files = [
    ...ctx.attachments,
    ...uploaded.filter((u) => !ctx.attachments.some((a) => a.id === u.id)),
  ];

  async function resend(id) {
    try {
      const res = await api.post(`/tasks/emails/${id}/resend`);
      toast(
        res.data.status === "sent"
          ? "Email sent"
          : `Not sent: ${res.data.error ?? res.data.status}`,
        res.data.status === "sent" ? "success" : "error",
      );
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return (
    <div className="space-y-4 rounded-lg bg-slate-50 p-4">
      <div>
        <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Files
        </p>
        {files.length || ctx.permissions.act ? (
          <FilePicker
            taskId={taskId}
            files={files}
            onUploaded={(list) => setUploaded((u) => [...u, ...list])}
          />
        ) : (
          <p className="text-sm text-slate-500">No files</p>
        )}
      </div>
      {ctx.emails.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Vendor emails
          </p>
          <ul className="space-y-1.5">
            {ctx.emails.map((m) => (
              <li
                key={m.id}
                className="flex flex-wrap items-center gap-2 text-sm"
              >
                <Mail className="h-4 w-4 text-slate-400" />
                <span className="font-medium">{m.vendor_code}</span>
                {m.status === "sent" ? (
                  <Badge color="green">
                    <CheckCircle2 className="h-3 w-3" /> Sent{" "}
                    {fmtDateTime(m.sent_at)}
                  </Badge>
                ) : (
                  <Badge color={m.status === "failed" ? "red" : "amber"}>
                    {m.status === "not_configured"
                      ? "Not sent: email not set up"
                      : "Failed"}
                  </Badge>
                )}
                {m.drive_link && (
                  <a
                    href={m.drive_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-brand-700 hover:underline"
                  >
                    <Link2 className="h-3.5 w-3.5" /> Drive link
                  </a>
                )}
                {m.status !== "sent" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={RotateCw}
                    onClick={() => resend(m.id)}
                  >
                    Send again
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * Buttons for one task. `task` needs: task_id, task_status, step_status, mode, is_first (no previous station).
 * `asWorker`: the viewer works on this step. Only workers move a job; admins get hold / resume only.
 */
export default function TaskActions({ task, asWorker = false, onChanged }) {
  const { can } = useAuth();
  const [modal, setModal] = useState(null);
  const { toast } = useFeedback();
  const [starting, setStarting] = useState(false);
  const closed = ["completed", "cancelled"].includes(task.task_status);
  if (closed) return null;
  const held = task.task_status === "on_hold";
  // only the person doing the job moves it on; admins can watch and hold/resume
  const canWork = asWorker;
  const outsourced = task.mode === "outsource";
  // at the delivery station the whole order is handled from the Delivery page
  const atDelivery = task.station_type === "delivery";

  async function start() {
    setStarting(true);
    try {
      await api.post(`/tasks/${task.task_id}/start`);
      toast("Job started");
      onChanged();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {atDelivery && (
        <Link
          href="/delivery"
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
        >
          <Truck className="h-3.5 w-3.5" /> At delivery – open Delivery page
        </Link>
      )}
      {canWork &&
        !held &&
        !atDelivery &&
        task.step_status === "pending" &&
        !outsourced && (
          <Button
            size="sm"
            variant="secondary"
            icon={Play}
            loading={starting}
            onClick={start}
          >
            Start
          </Button>
        )}
      {canWork && !held && !atDelivery && (
        <Button
          size="sm"
          icon={outsourced ? PackageCheck : Send}
          onClick={() => setModal("forward")}
        >
          {outsourced ? "Received from vendor" : "Done & forward"}
        </Button>
      )}
      {canWork && !held && !task.is_first && (
        <Button
          size="sm"
          variant="ghost-danger"
          icon={Undo2}
          onClick={() => setModal("reverse")}
        >
          Send back
        </Button>
      )}
      {canWork && !held && !outsourced && !atDelivery && (
        <Button
          size="sm"
          variant="ghost"
          icon={UserCog}
          onClick={() => setModal("reassign")}
        >
          Hand over
        </Button>
      )}
      {can("workflow.hold") &&
        (held ? (
          <Button
            size="sm"
            variant="secondary"
            icon={PlayCircle}
            onClick={() => setModal("resume")}
          >
            Resume
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            icon={PauseCircle}
            onClick={() => setModal("hold")}
          >
            Hold
          </Button>
        ))}
      {modal === "forward" && (
        <ForwardModal
          taskId={task.task_id}
          onClose={() => setModal(null)}
          onDone={onChanged}
        />
      )}
      {modal === "reverse" && (
        <ReverseModal
          taskId={task.task_id}
          onClose={() => setModal(null)}
          onDone={onChanged}
        />
      )}
      {modal === "reassign" && (
        <ReassignModal
          taskId={task.task_id}
          onClose={() => setModal(null)}
          onDone={onChanged}
        />
      )}
      {(modal === "hold" || modal === "resume") && (
        <HoldModal
          taskId={task.task_id}
          resume={modal === "resume"}
          onClose={() => setModal(null)}
          onDone={onChanged}
        />
      )}
    </div>
  );
}
