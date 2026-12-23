"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
  Send,
  Search,
  MapPin,
  Phone,
} from "lucide-react";
import { api } from "@/lib/api";
import { useDebounced } from "@/lib/useApi";
import { fmtMoney } from "@/lib/format";
import { RequirePermission } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import {
  Button,
  Card,
  PageHeader,
  PageLoader,
  Input,
  Textarea,
  Select,
  ErrorAlert,
  Badge,
  cx,
} from "@/components/ui";

const emptyClient = {
  name: "",
  mobile: "",
  company: "",
  email: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};
const newRow = () => ({
  key: Math.random().toString(36).slice(2),
  product_id: "",
  qty: "",
  specs: "",
});

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Same rule as the API: highest slab whose min_qty <= qty; amount = qty / per_qty * price. */
function priceFor(product, qty) {
  if (!product || !(qty > 0)) return null;
  const slab = [...product.slabs].reverse().find((s) => s.min_qty <= qty);
  if (!slab)
    return {
      error: `Minimum ${product.slabs[0]?.min_qty ?? "?"} ${product.unit}`,
    };
  return {
    slab,
    amount: Math.round((qty / slab.per_qty) * slab.price * 100) / 100,
  };
}

function ClientPicker({ value, onChange, error }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const search = useDebounced(q, 250);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    api
      .get("/prs/client-search", { q: search })
      .then((res) => alive && setResults(res.data))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [search, open]);

  useEffect(() => {
    const close = (e) =>
      box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (value) {
    return (
      <div className="flex items-start justify-between gap-3 rounded-lg border border-brand-200 bg-brand-50/60 px-4 py-3">
        <div className="space-y-0.5 text-sm">
          <p className="font-semibold text-slate-900">
            {value.name}{" "}
            {value.company && (
              <span className="font-normal text-slate-500">
                · {value.company}
              </span>
            )}
          </p>
          <p className="flex items-center gap-1.5 text-slate-600">
            <Phone className="h-3.5 w-3.5" /> {value.mobile}
          </p>
          {(value.address || value.city) && (
            <p className="flex items-start gap-1.5 text-slate-600">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{" "}
              {[value.address, value.city, value.pincode]
                .filter(Boolean)
                .join(", ")}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          icon={X}
          onClick={() => onChange(null)}
        >
          Change
        </Button>
      </div>
    );
  }

  return (
    <div ref={box} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          className={cx("input pl-9", error && "input-error")}
          placeholder="Search client by name, mobile or company…"
          value={q}
          onFocus={() => {
            setOpen(true);
            setLoading(true);
          }}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setLoading(true);
          }}
          aria-label="Search client"
        />
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {open && (
        <ul className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {loading && !results.length && (
            <li className="px-4 py-3 text-sm text-slate-500">Searching…</li>
          )}
          {!loading && !results.length && (
            <li className="px-4 py-3 text-sm text-slate-500">
              No client found. Use “New client”.
            </li>
          )}
          {results.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="block w-full px-4 py-2 text-left hover:bg-brand-50"
                onClick={() => {
                  onChange(c);
                  setOpen(false);
                  setQ("");
                }}
              >
                <span className="block text-sm font-medium text-slate-900">
                  {c.name}{" "}
                  {c.company && (
                    <span className="font-normal text-slate-500">
                      · {c.company}
                    </span>
                  )}
                </span>
                <span className="block text-xs text-slate-500">
                  {c.mobile}
                  {c.city ? ` · ${c.city}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NewPrInner() {
  const router = useRouter();
  const { toast } = useFeedback();
  const [options, setOptions] = useState(null);
  const [loadError, setLoadError] = useState("");

  const [mode, setMode] = useState("existing"); // existing | new
  const [client, setClient] = useState(null);
  const [newClient, setNewClient] = useState(emptyClient);
  const [rows, setRows] = useState([newRow()]);
  const [delivery, setDelivery] = useState({
    delivery_method_id: "",
    destination_city: "",
    delivery_date: "",
    delivery_time: "",
    delivery_address: "",
    delivery_city: "",
    delivery_pincode: "",
  });
  const [remarks, setRemarks] = useState("");
  const [designerId, setDesignerId] = useState("");
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/prs/form-options")
      .then((res) => {
        setOptions(res.data);
        const first = res.data.delivery_methods[0];
        if (first)
          setDelivery((d) => ({ ...d, delivery_method_id: String(first.id) }));
      })
      .catch((err) => setLoadError(err.message));
  }, []);

  const productById = useMemo(
    () =>
      Object.fromEntries(
        (options?.products ?? []).map((p) => [String(p.id), p]),
      ),
    [options],
  );
  const groups = useMemo(() => {
    const g = new Map();
    for (const p of options?.products ?? []) {
      if (!g.has(p.category_name)) g.set(p.category_name, []);
      g.get(p.category_name).push(p);
    }
    return [...g.entries()];
  }, [options]);

  if (!options)
    return loadError ? <ErrorAlert message={loadError} /> : <PageLoader />;

  const method = options.delivery_methods.find(
    (m) => String(m.id) === delivery.delivery_method_id,
  );
  const lines = rows.map((r) => {
    const product = productById[r.product_id];
    return { ...r, product, price: priceFor(product, Number(r.qty)) };
  });
  const total = lines.reduce((s, l) => s + (l.price?.amount ?? 0), 0);
  const setD = (k) => (e) => setDelivery({ ...delivery, [k]: e.target.value });
  const setNC = (k) => (e) =>
    setNewClient({ ...newClient, [k]: e.target.value });
  const setRow = (key, k, val) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [k]: val } : r)));

  function pickClient(c) {
    setClient(c);
    // pre-fill delivery address from the client; it can still be changed for this PR
    setDelivery((d) => ({
      ...d,
      delivery_address: c?.address ?? "",
      delivery_city: c?.city ?? "",
      delivery_pincode: c?.pincode ?? "",
      destination_city: d.destination_city || (c?.city ?? ""),
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setError("");
    const body = {
      ...(mode === "existing"
        ? { client_id: client?.id ?? null }
        : { new_client: newClient }),
      delivery_method_id: delivery.delivery_method_id,
      destination_city: method?.requires_city ? delivery.destination_city : "",
      delivery_date: delivery.delivery_date,
      delivery_time: delivery.delivery_time,
      // for a new client the address typed in the client section is used
      ...(mode === "existing"
        ? {
            delivery_address: delivery.delivery_address,
            delivery_city: delivery.delivery_city,
            delivery_pincode: delivery.delivery_pincode,
          }
        : {}),
      remarks,
      designer_id: designerId,
      items: rows
        .filter((r) => r.product_id || r.qty)
        .map((r) => ({ product_id: r.product_id, qty: r.qty, specs: r.specs })),
    };
    try {
      const res = await api.post("/prs", body);
      toast(`${res.data.pr_no} created and sent to the design station`);
      router.push(`/prs/${res.data.id}`);
    } catch (err) {
      setErrors(err.errors);
      setError(err.message);
      setSaving(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const rowError = (i, field) => errors[`items.${i}.${field}`];

  return (
    <form onSubmit={submit}>
      <PageHeader
        title="New purchase request"
        description="Fill client, products and delivery. On submit, every product goes to its first station (Designer)."
      >
        <Link
          href="/prs"
          className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> Purchase requests
        </Link>
      </PageHeader>
      <ErrorAlert message={error} />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* ---- Client ---- */}
          <Card
            title="1. Client"
            actions={
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-sm">
                {[
                  ["existing", "Existing client", Users],
                  ["new", "New client", UserPlus],
                ].map(([key, label, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMode(key)}
                    className={cx(
                      "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium",
                      mode === key
                        ? "bg-white text-brand-700 shadow-sm"
                        : "text-slate-500 hover:text-slate-800",
                    )}
                  >
                    <Icon className="h-4 w-4" /> {label}
                  </button>
                ))}
              </div>
            }
          >
            {mode === "existing" ? (
              <ClientPicker
                value={client}
                onChange={pickClient}
                error={errors.client_id}
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Client name"
                  required
                  value={newClient.name}
                  error={errors["new_client.name"]}
                  onChange={setNC("name")}
                />
                <Input
                  label="Mobile"
                  type="tel"
                  required
                  value={newClient.mobile}
                  error={errors["new_client.mobile"]}
                  onChange={setNC("mobile")}
                />
                <Input
                  label="Company / firm"
                  value={newClient.company}
                  onChange={setNC("company")}
                />
                <Input
                  label="Email"
                  type="email"
                  value={newClient.email}
                  error={errors["new_client.email"]}
                  onChange={setNC("email")}
                />
                <Textarea
                  label="Delivery Address"
                  className="sm:col-span-2"
                  rows={2}
                  value={newClient.address}
                  error={errors["new_client.address"]}
                  onChange={setNC("address")}
                />
                <Input
                  label="City"
                  value={newClient.city}
                  onChange={setNC("city")}
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="State"
                    value={newClient.state}
                    onChange={setNC("state")}
                  />
                  <Input
                    label="Pincode"
                    value={newClient.pincode}
                    onChange={setNC("pincode")}
                  />
                </div>
                <p className="text-xs text-slate-500 sm:col-span-2">
                  The client is saved to the client list when the PR is created.
                </p>
              </div>
            )}
          </Card>

          {/* ---- Products ---- */}
          <Card
            title="2. Products"
            description="Price comes from the current price slabs and is locked into this PR."
          >
            <div className="space-y-3">
              {lines.map((l, i) => (
                <div
                  key={l.key}
                  className="rounded-lg border border-slate-200 p-3"
                >
                  <div className="grid gap-3 sm:grid-cols-[1fr_130px_auto]">
                    <div>
                      <select
                        className={cx(
                          "input",
                          rowError(i, "product_id") && "input-error",
                        )}
                        value={l.product_id}
                        onChange={(e) =>
                          setRow(l.key, "product_id", e.target.value)
                        }
                        aria-label="Product"
                      >
                        <option value="">Select product…</option>
                        {groups.map(([cat, products]) => (
                          <optgroup key={cat} label={cat}>
                            {products.map((p) => {
                              const ready = p.slabs.length && p.station_count;
                              return (
                                <option
                                  key={p.id}
                                  value={p.id}
                                  disabled={!ready}
                                >
                                  {p.parent_name
                                    ? `${p.parent_name} › ${p.name}`
                                    : p.name}
                                  {!p.slabs.length
                                    ? " (no price)"
                                    : !p.station_count
                                      ? " (no station flow)"
                                      : ""}
                                </option>
                              );
                            })}
                          </optgroup>
                        ))}
                      </select>
                      {rowError(i, "product_id") && (
                        <p className="mt-1 text-xs text-red-600">
                          {rowError(i, "product_id")}
                        </p>
                      )}
                    </div>
                    <div>
                      <div className="relative">
                        <input
                          className={cx(
                            "input pr-12",
                            rowError(i, "qty") && "input-error",
                          )}
                          type="number"
                          min="1"
                          placeholder="Qty"
                          value={l.qty}
                          onChange={(e) => setRow(l.key, "qty", e.target.value)}
                          aria-label="Quantity"
                        />
                        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-slate-400">
                          {l.product?.unit}
                        </span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost-danger"
                      className="h-9 w-9 self-start"
                      disabled={rows.length === 1}
                      onClick={() =>
                        setRows((rs) => rs.filter((r) => r.key !== l.key))
                      }
                      aria-label="Remove product"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <input
                    className="input mt-3"
                    placeholder="Job details: size, paper, colour, one/both side, text… (optional)"
                    value={l.specs}
                    onChange={(e) => setRow(l.key, "specs", e.target.value)}
                    aria-label="Job details"
                  />
                  <div className="mt-2 flex min-h-5 flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-xs text-slate-500">
                      {l.price?.slab
                        ? `${fmtMoney(l.price.slab.price)} per ${l.price.slab.per_qty} ${l.product.unit} (slab from ${l.price.slab.min_qty})`
                        : l.product && l.product.slabs.length
                          ? `Slabs: ${l.product.slabs.map((s) => `${s.min_qty}+ → ${fmtMoney(s.price)}/${s.per_qty}`).join(", ")}`
                          : ""}
                    </span>
                    {(rowError(i, "qty") || l.price?.error) && (
                      <span className="text-xs text-red-600">
                        {rowError(i, "qty") || l.price.error}
                      </span>
                    )}
                    {l.price?.amount !== undefined && (
                      <span className="font-semibold text-slate-900">
                        {fmtMoney(l.price.amount)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={Plus}
              className="mt-3"
              onClick={() => setRows((rs) => [...rs, newRow()])}
            >
              Add another product
            </Button>
          </Card>

          {/* ---- Delivery ---- */}
          <Card title="3. Delivery">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="mb-1.5 text-sm font-medium text-slate-700">
                  Delivery method<span className="ml-0.5 text-red-500">*</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {options.delivery_methods.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setDelivery({
                          ...delivery,
                          delivery_method_id: String(m.id),
                        })
                      }
                      className={cx(
                        "rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
                        delivery.delivery_method_id === String(m.id)
                          ? "border-brand-600 bg-brand-600 text-white shadow-sm"
                          : "border-slate-300 bg-white text-slate-700 hover:border-brand-400",
                      )}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
                {errors.delivery_method_id && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.delivery_method_id}
                  </p>
                )}
              </div>
              {method?.requires_city ? (
                <Input
                  label="Destination city"
                  required
                  className="sm:col-span-2"
                  hint={`Outstation delivery by ${method.name}`}
                  value={delivery.destination_city}
                  error={errors.destination_city}
                  onChange={setD("destination_city")}
                />
              ) : null}
              <Input
                label="Delivery date"
                type="date"
                required
                min={todayStr()}
                value={delivery.delivery_date}
                error={errors.delivery_date}
                onChange={setD("delivery_date")}
              />
              <Input
                label="Delivery time"
                type="time"
                value={delivery.delivery_time}
                error={errors.delivery_time}
                onChange={setD("delivery_time")}
              />
              {mode === "existing" && (
                <>
                  <Textarea
                    label="Delivery Address"
                    className="sm:col-span-2"
                    rows={2}
                    hint={
                      client
                        ? "Filled from the client. Change it if this order goes somewhere else."
                        : "Select a client to fill this in"
                    }
                    value={delivery.delivery_address}
                    error={errors.delivery_address}
                    onChange={setD("delivery_address")}
                  />
                  <Input
                    label="City"
                    value={delivery.delivery_city}
                    onChange={setD("delivery_city")}
                  />
                  <Input
                    label="Pincode"
                    value={delivery.delivery_pincode}
                    onChange={setD("delivery_pincode")}
                  />
                </>
              )}
              <Textarea
                label="Remarks"
                className="sm:col-span-2"
                rows={2}
                placeholder="Anything the team should know"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
          </Card>
        </div>

        {/* ---- Summary ---- */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card title="Summary">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Client</dt>
                <dd className="text-right font-medium text-slate-900">
                  {mode === "existing"
                    ? (client?.name ?? "—")
                    : newClient.name || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Products</dt>
                <dd className="font-medium text-slate-900">
                  {lines.filter((l) => l.product).length}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Delivery</dt>
                <dd className="text-right font-medium text-slate-900">
                  {method?.name ?? "—"}
                  {delivery.delivery_date && (
                    <span className="block text-xs font-normal text-slate-500">
                      {delivery.delivery_date}
                    </span>
                  )}
                </dd>
              </div>
            </dl>
            <div className="mt-4 border-t border-slate-100 pt-4">
              <div className="flex items-end justify-between">
                <span className="text-sm text-slate-500">Total</span>
                <span className="text-2xl font-semibold text-brand-950 tabular-nums">
                  {fmtMoney(total)}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Final amounts are re-checked on save.
              </p>
            </div>
            <Select
              label="Send to designer"
              className="mt-5"
              value={designerId}
              onChange={(e) => setDesignerId(e.target.value)}
              placeholder="Select designer"
              required
              options={options.designers.map((d) => ({
                value: String(d.id),
                label: d.name,
              }))}
              error={errors.designer_id}
              hint={
                designerId ? "Only this designer will see the job." : undefined
              }
            />
            <Button
              type="submit"
              className="mt-4 w-full justify-center"
              icon={Send}
              loading={saving}
            >
              Create PR &amp; send to designer
            </Button>
            {lines.some((l) => l.product) && (
              <div className="mt-4 space-y-1.5">
                {lines
                  .filter((l) => l.product)
                  .map((l) => (
                    <div
                      key={l.key}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-slate-600">
                        {l.product.parent_name
                          ? `${l.product.parent_name} › ${l.product.name}`
                          : l.product.name}
                      </span>
                      <Badge>{l.qty || 0}</Badge>
                    </div>
                  ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </form>
  );
}

export default function NewPrPage() {
  return (
    <RequirePermission perms={["pr.create"]}>
      <NewPrInner />
    </RequirePermission>
  );
}
