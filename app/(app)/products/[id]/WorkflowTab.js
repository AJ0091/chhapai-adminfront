"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, ArrowDown, Trash2, Plus, ChevronRight, Copy } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import { Button, Card, ErrorAlert, Spinner, Badge, EmptyState } from "@/components/ui";

const TYPE_COLOR = { design: "purple", production: "blue", packing: "amber", delivery: "green", other: "gray" };
const toDraft = (rows) =>
  rows.map((r) => ({ station_id: r.station_id, default_user_id: r.default_user_id ? String(r.default_user_id) : "" }));

export default function WorkflowTab({ product, onChanged }) {
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const canEdit = can("workflow_mapping.manage");
  const [saved, setSaved] = useState(null);
  const [steps, setSteps] = useState(null);
  const [stations, setStations] = useState([]);
  const [staff, setStaff] = useState({}); // station_id -> users
  const [adding, setAdding] = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    const reqs = [api.get(`/products/${product.id}/workflow`), api.get("/stations", { all: 1 })];
    if (canEdit) reqs.push(api.get("/products", { all: 1 }));
    Promise.all(reqs)
      .then(([wf, st, pr]) => {
        if (!alive) return;
        setSaved(wf.data);
        setSteps(toDraft(wf.data));
        setStations(st.data);
        if (pr) setProducts(pr.data.filter((p) => p.id !== product.id && p.station_count > 0));
      })
      .catch((err) => setError(err.message));
    return () => {
      alive = false;
    };
  }, [product.id, canEdit]);

  // load the staff list of every station in the flow (for the default-staff dropdown)
  const requested = useRef(new Set());
  useEffect(() => {
    if (!steps || !canEdit) return;
    for (const s of steps) {
      if (requested.current.has(s.station_id)) continue;
      requested.current.add(s.station_id);
      api
        .get(`/stations/${s.station_id}/users`)
        .then((res) => setStaff((m) => ({ ...m, [s.station_id]: res.data })))
        .catch(() => {});
    }
  }, [steps, canEdit]);

  const stationById = useMemo(() => Object.fromEntries(stations.map((s) => [s.id, s])), [stations]);
  const available = stations.filter((s) => s.is_active && !steps?.some((x) => x.station_id === s.id));
  const dirty = saved && steps && JSON.stringify(toDraft(saved)) !== JSON.stringify(steps);

  const move = (i, dir) =>
    setSteps((s) => {
      const n = [...s];
      [n[i], n[i + dir]] = [n[i + dir], n[i]];
      return n;
    });

  async function save() {
    setSaving(true);
    setError("");
    try {
      const res = await api.put(`/products/${product.id}/workflow`, {
        steps: steps.map((s) => ({ station_id: s.station_id, default_user_id: s.default_user_id || null })),
      });
      setSaved(res.data);
      setSteps(toDraft(res.data));
      toast("Station flow saved. It applies to new PRs.");
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    const source = products.find((p) => String(p.id) === copyFrom);
    if (!source) return;
    const ok = await confirm({
      title: "Copy station flow?",
      message: `The current flow will be replaced with the flow of "${source.name}".`,
      confirmText: "Copy",
    });
    if (!ok) return;
    try {
      const res = await api.post(`/products/${product.id}/workflow/copy-from/${source.id}`);
      setSaved(res.data);
      setSteps(toDraft(res.data));
      setCopyFrom("");
      toast("Flow copied");
      onChanged?.();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!steps)
    return error ? (
      <ErrorAlert message={error} />
    ) : (
      <div className="flex justify-center py-10">
        <Spinner />
      </div>
    );

  return (
    <div className="space-y-6">
      {steps.length > 0 && (
        <Card title="Flow preview" bodyClassName="flex flex-wrap items-center gap-y-2 py-4">
          {steps.map((s, i) => (
            <Fragment key={s.station_id}>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm font-medium text-slate-700">
                {stationById[s.station_id]?.name}
              </span>
              {i < steps.length - 1 && <ChevronRight className="mx-1 h-4 w-4 text-slate-300" />}
            </Fragment>
          ))}
        </Card>
      )}

      <Card
        title="Station flow"
        description="Every PR for this product follows these stations in order. Changes apply to new PRs only."
        actions={
          canEdit &&
          products.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                className="input w-52"
                value={copyFrom}
                onChange={(e) => setCopyFrom(e.target.value)}
                aria-label="Copy flow from product"
              >
                <option value="">Copy flow from…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.parent_name ? `${p.parent_name} › ` : ""}
                    {p.name}
                  </option>
                ))}
              </select>
              <Button variant="secondary" size="sm" icon={Copy} onClick={copy} disabled={!copyFrom}>
                Copy
              </Button>
            </div>
          )
        }
      >
        <ErrorAlert message={error} />
        {!steps.length ? (
          <EmptyState
            title="No stations in this flow"
            description={
              canEdit
                ? "Add stations below in the order the work happens, e.g. Designer → Printing → Lamination → Cutting → Packing → Delivery."
                : undefined
            }
          />
        ) : (
          <ol className="space-y-2">
            {steps.map((s, i) => {
              const st = stationById[s.station_id];
              const staffList = staff[s.station_id] ?? [];
              return (
                <li
                  key={s.station_id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-semibold text-gold-300">
                    {i + 1}
                  </span>
                  <div className="min-w-40 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-slate-900">{st?.name}</span>
                      {st && <Badge color={TYPE_COLOR[st.station_type]}>{st.station_type}</Badge>}
                      {st?.allows_outsource ? <Badge color="pink">Outsource allowed</Badge> : null}
                      {st && !st.is_active && <Badge color="red">Inactive</Badge>}
                    </div>
                  </div>
                  {canEdit ? (
                    <>
                      <select
                        className="input w-full sm:w-56"
                        value={s.default_user_id}
                        onChange={(e) => setSteps((all) => all.map((x, j) => (j === i ? { ...x, default_user_id: e.target.value } : x)))}
                        aria-label="Default staff"
                      >
                        <option value="">{staffList.length ? "No default staff" : "No staff at this station"}</option>
                        {staffList.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-0.5">
                        <Button size="icon" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={i === steps.length - 1}
                          onClick={() => move(i, 1)}
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost-danger"
                          onClick={() => setSteps((all) => all.filter((_, j) => j !== i))}
                          aria-label="Remove"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </>
                  ) : (
                    <span className="text-sm text-slate-500">
                      {saved.find((x) => x.station_id === s.station_id)?.default_user_name ?? "No default staff"}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {canEdit && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2">
              <select className="input w-56" value={adding} onChange={(e) => setAdding(e.target.value)} aria-label="Station to add">
                <option value="">{available.length ? "Choose a station…" : "All stations are added"}</option>
                {available.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <Button
                variant="secondary"
                icon={Plus}
                disabled={!adding}
                onClick={() => {
                  setSteps((all) => [...all, { station_id: Number(adding), default_user_id: "" }]);
                  setAdding("");
                }}
              >
                Add
              </Button>
              {!stations.length && (
                <Link href="/stations" className="text-sm text-brand-700 hover:underline">
                  Create stations first
                </Link>
              )}
            </div>
            <div className="flex items-center gap-3">
              {dirty && <span className="text-xs text-amber-700">Unsaved changes</span>}
              <Button onClick={save} loading={saving} disabled={!dirty}>
                Save flow
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
