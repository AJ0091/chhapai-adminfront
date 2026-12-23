"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2, History, Calculator } from "lucide-react";
import { api } from "@/lib/api";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { useAuth } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import { Button, Card, ErrorAlert, Spinner, EmptyState, Badge } from "@/components/ui";

const blank = () => ({ min_qty: "", per_qty: "1", price: "" });

/** Mirrors the API quote logic: highest slab with min_qty <= qty; amount = qty / per_qty * price. */
function quoteFrom(slabs, qty) {
  const s = [...slabs].filter((x) => Number(x.min_qty) <= qty).sort((a, b) => Number(b.min_qty) - Number(a.min_qty))[0];
  if (!s) return null;
  return { slab: s, amount: Math.round((qty / Number(s.per_qty)) * Number(s.price) * 100) / 100 };
}

export default function PricingTab({ product, onChanged }) {
  const { can } = useAuth();
  const { toast } = useFeedback();
  const canEdit = can("prices.manage");
  const [slabs, setSlabs] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState(null);
  const [qty, setQty] = useState("");

  const load = useCallback(
    () =>
      api
        .get(`/products/${product.id}/prices`)
        .then((res) => {
          setSlabs(res.data);
          setDraft(
            res.data.length
              ? res.data.map((s) => ({ min_qty: String(s.min_qty), per_qty: String(s.per_qty), price: String(Number(s.price)) }))
              : [blank()],
          );
        })
        .catch((err) => setError(err.message)),
    [product.id],
  );
  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(() => {
    if (!slabs || !draft) return false;
    const norm = (arr) =>
      JSON.stringify(arr.map((s) => [Number(s.min_qty), Number(s.per_qty), Number(s.price)]).sort((a, b) => a[0] - b[0]));
    return norm(slabs) !== norm(draft.filter((d) => d.min_qty !== "" || d.price !== ""));
  }, [slabs, draft]);

  const setRow = (i, k, val) => setDraft((d) => d.map((r, j) => (j === i ? { ...r, [k]: val } : r)));

  async function save() {
    setSaving(true);
    setError("");
    try {
      const rows = draft.filter((d) => d.min_qty !== "" || d.price !== "");
      await api.put(`/products/${product.id}/prices`, { slabs: rows });
      toast("New prices saved. Existing PRs keep their old prices.");
      await load();
      setHistory(null);
      onChanged?.();
    } catch (err) {
      setError(err.errors && Object.keys(err.errors).length ? `${err.message}: ${Object.values(err.errors).join(", ")}` : err.message);
    } finally {
      setSaving(false);
    }
  }

  async function showHistory() {
    try {
      const res = await api.get(`/products/${product.id}/prices`, { history: 1 });
      setHistory(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!slabs)
    return error ? (
      <ErrorAlert message={error} />
    ) : (
      <div className="flex justify-center py-10">
        <Spinner />
      </div>
    );
  const q = Number(qty);
  const quote = q > 0 ? quoteFrom(slabs, q) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card
        title="Price slabs"
        description="The price for a quantity comes from the highest slab whose minimum quantity it reaches."
        actions={
          <Button variant="ghost" size="sm" icon={History} onClick={showHistory}>
            History
          </Button>
        }
      >
        <ErrorAlert message={error} />
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <th className="pr-3 pb-2">From quantity</th>
                <th className="pr-3 pb-2">Price (₹)</th>
                <th className="pr-3 pb-2">For every</th>
                <th className="pr-3 pb-2">Per {product.unit}</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {draft.map((r, i) => (
                <tr key={i}>
                  <td className="py-1.5 pr-3">
                    <input
                      className="input w-28"
                      type="number"
                      min="1"
                      disabled={!canEdit}
                      value={r.min_qty}
                      onChange={(e) => setRow(i, "min_qty", e.target.value)}
                      placeholder="e.g. 100"
                      aria-label="From quantity"
                    />
                  </td>
                  <td className="py-1.5 pr-3">
                    <input
                      className="input w-28"
                      type="number"
                      min="0"
                      step="0.01"
                      disabled={!canEdit}
                      value={r.price}
                      onChange={(e) => setRow(i, "price", e.target.value)}
                      placeholder="e.g. 500"
                      aria-label="Price"
                    />
                  </td>
                  <td className="py-1.5 pr-3">
                    <div className="flex items-center gap-2">
                      <input
                        className="input w-24"
                        type="number"
                        min="1"
                        disabled={!canEdit}
                        value={r.per_qty}
                        onChange={(e) => setRow(i, "per_qty", e.target.value)}
                        aria-label="Per quantity"
                      />
                      <span className="text-xs text-slate-500">{product.unit}</span>
                    </div>
                  </td>
                  <td className="py-1.5 pr-3 text-xs whitespace-nowrap text-slate-500">
                    {Number(r.price) >= 0 && Number(r.per_qty) > 0 && r.price !== "" ? fmtMoney(Number(r.price) / Number(r.per_qty)) : "—"}
                  </td>
                  <td className="py-1.5 text-right">
                    {canEdit && draft.length > 1 && (
                      <Button
                        size="icon"
                        variant="ghost-danger"
                        onClick={() => setDraft((d) => d.filter((_, j) => j !== i))}
                        aria-label="Remove slab"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {canEdit && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <Button variant="secondary" size="sm" icon={Plus} onClick={() => setDraft((d) => [...d, blank()])}>
              Add slab
            </Button>
            <div className="flex items-center gap-3">
              {dirty && <span className="text-xs text-amber-700">Unsaved changes</span>}
              <Button onClick={save} loading={saving} disabled={!dirty}>
                Save prices
              </Button>
            </div>
          </div>
        )}
        {!slabs.length && (
          <p className="mt-3 text-xs text-amber-700">No price is set yet. PRs cannot be created for this product until it has a price.</p>
        )}
      </Card>

      <div className="space-y-6">
        <Card title="Price check" bodyClassName="space-y-3">
          <label className="block text-sm font-medium text-slate-700" htmlFor="qty-check">
            Quantity
          </label>
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-slate-400" />
            <input
              id="qty-check"
              className="input"
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="e.g. 500"
            />
          </div>
          {q > 0 &&
            (quote ? (
              <div className="rounded-lg bg-brand-50 px-4 py-3">
                <p className="text-2xl font-semibold text-brand-800">{fmtMoney(quote.amount)}</p>
                <p className="mt-1 text-xs text-brand-700">
                  {q} {product.unit} at {fmtMoney(quote.slab.price)} per {quote.slab.per_qty} (slab from {quote.slab.min_qty})
                </p>
              </div>
            ) : (
              <p className="text-sm text-amber-700">No saved slab covers this quantity.</p>
            ))}
          <p className="text-xs text-slate-400">Uses saved prices only.</p>
        </Card>
      </div>

      {history && (
        <Card
          title="Price history"
          description="Every price ever set. Old PRs keep the price that was active when they were created."
          className="lg:col-span-2"
          bodyClassName="p-0"
        >
          {history.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-2">From qty</th>
                    <th className="px-4 py-2">Price</th>
                    <th className="px-4 py-2">Valid from</th>
                    <th className="px-4 py-2">Valid until</th>
                    <th className="px-4 py-2">Set by</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((h) => (
                    <tr key={h.id} className={h.effective_to ? "text-slate-500" : ""}>
                      <td className="px-4 py-2">{h.min_qty}</td>
                      <td className="px-4 py-2">
                        {fmtMoney(h.price)} / {h.per_qty}
                      </td>
                      <td className="px-4 py-2">{fmtDateTime(h.effective_from)}</td>
                      <td className="px-4 py-2">{h.effective_to ? fmtDateTime(h.effective_to) : <Badge color="green">Current</Badge>}</td>
                      <td className="px-4 py-2">{h.created_by_name ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No price history" />
          )}
        </Card>
      )}
    </div>
  );
}
