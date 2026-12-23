"use client";

import { useEffect, useMemo, useState } from "react";
import { Users } from "lucide-react";
import MasterPage from "@/components/MasterPage";
import { api } from "@/lib/api";
import { useFeedback } from "@/components/ui/feedback";
import { Badge, Button, Modal, ErrorAlert, Spinner } from "@/components/ui";
import { SearchInput } from "@/components/ui/table";

const TYPES = [
  { value: "design", label: "Design" },
  { value: "production", label: "Production" },
  { value: "packing", label: "Packing" },
  { value: "delivery", label: "Delivery" },
  { value: "other", label: "Other" },
];
const TYPE_COLOR = { design: "purple", production: "blue", packing: "amber", delivery: "green", other: "gray" };

const FIELDS = [
  { name: "name", label: "Station name", required: true, placeholder: "e.g. Printing, Lamination, Spot UV" },
  { name: "code", label: "Code", required: true, placeholder: "e.g. PRINT" },
  { name: "station_type", label: "Type", type: "select", required: true, options: TYPES, placeholder: undefined },
  { name: "department_id", label: "Department", type: "select", optionsEndpoint: "/departments", placeholder: "None" },
  { name: "sort_order", label: "Display order", type: "number" },
  {
    name: "allows_outsource",
    label: "Work can be outsourced",
    type: "toggle",
    hint: "Designer may send this step to an outsource vendor instead of in-house staff",
  },
  { name: "description", label: "Description", type: "textarea" },
];

const COLUMNS = [
  {
    key: "name",
    header: "Station",
    render: (r) => (
      <div>
        <div className="font-medium text-slate-900">{r.name}</div>
        <div className="font-mono text-xs text-slate-500">{r.code}</div>
      </div>
    ),
  },
  {
    key: "station_type",
    header: "Type",
    render: (r) => <Badge color={TYPE_COLOR[r.station_type]}>{TYPES.find((t) => t.value === r.station_type)?.label}</Badge>,
  },
  { key: "department_name", header: "Department" },
  {
    key: "allows_outsource",
    header: "Mode",
    render: (r) => (r.allows_outsource ? <Badge color="pink">In-house + Outsource</Badge> : <Badge>In-house</Badge>),
  },
  { key: "staff_count", header: "Staff", render: (r) => `${r.staff_count} member${r.staff_count === 1 ? "" : "s"}` },
];

function StationStaffModal({ station, onClose, onSaved }) {
  const { toast } = useFeedback();
  const [users, setUsers] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/users", { all: 1, is_active: 1 }), api.get(`/stations/${station.id}/users`)])
      .then(([all, current]) => {
        setUsers(all.data.filter((u) => u.role_code !== "super_admin"));
        setSelected(new Set(current.data.map((u) => u.id)));
      })
      .catch((err) => setError(err.message));
  }, [station.id]);

  const visible = useMemo(
    () => (users ?? []).filter((u) => `${u.name} ${u.email} ${u.role_name}`.toLowerCase().includes(q.toLowerCase())),
    [users, q],
  );
  const toggle = (id) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  async function save() {
    setSaving(true);
    try {
      await api.put(`/stations/${station.id}/users`, { user_ids: [...selected] });
      toast("Station staff updated");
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
      title={`Staff at ${station.name}`}
      description="People selected here can be assigned work at this station."
      footer={
        <>
          <span className="mr-auto self-center text-xs text-slate-500">{selected.size} selected</span>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} disabled={!users}>
            Save
          </Button>
        </>
      }
    >
      <ErrorAlert message={error} />
      {!users ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : (
        <>
          <SearchInput value={q} onChange={setQ} placeholder="Search staff…" className="mb-3" />
          <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
            {visible.map((u) => (
              <li key={u.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 accent-brand-600"
                    checked={selected.has(u.id)}
                    onChange={() => toggle(u.id)}
                  />
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-slate-800">{u.name}</span>
                    <span className="block text-xs text-slate-500">{u.email}</span>
                  </span>
                  <Badge>{u.role_name}</Badge>
                </label>
              </li>
            ))}
            {!visible.length && (
              <li className="px-3 py-6 text-center text-sm text-slate-500">No staff found. Add users under Users &amp; Staff first.</li>
            )}
          </ul>
        </>
      )}
    </Modal>
  );
}

export default function StationsPage() {
  const [staffFor, setStaffFor] = useState(null);
  const [reloadList, setReloadList] = useState(null);
  return (
    <>
      <MasterPage
        title="Stations"
        description="Every step a job can pass through. Add new stations like UV, Binding or Foil at any time."
        endpoint="/stations"
        viewPerms="stations.manage"
        managePerm="stations.manage"
        entityLabel="Station"
        columns={COLUMNS}
        fields={FIELDS}
        defaults={{ is_active: true, station_type: "production", sort_order: "0", allows_outsource: false }}
        extraFilters={(filters, setFilters) => (
          <select
            className="input w-auto"
            value={filters.station_type ?? ""}
            onChange={(e) => setFilters({ ...filters, station_type: e.target.value })}
            aria-label="Type filter"
          >
            <option value="">All types</option>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        )}
        rowActions={(row, reload) => (
          <Button
            size="sm"
            variant="secondary"
            icon={Users}
            onClick={() => {
              setStaffFor(row);
              setReloadList(() => reload);
            }}
          >
            Staff
          </Button>
        )}
      />
      {staffFor && <StationStaffModal station={staffFor} onClose={() => setStaffFor(null)} onSaved={() => reloadList?.()} />}
    </>
  );
}
