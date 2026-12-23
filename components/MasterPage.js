"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, useDebounced } from "@/lib/useApi";
import { useAuth, RequirePermission } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import { Button, Card, PageHeader, Modal, Input, Textarea, Select, Toggle, ErrorAlert, ActiveBadge, EmptyState, cx } from "@/components/ui";
import { DataTable, Pagination, SearchInput } from "@/components/ui/table";

/** Loads dropdown options for every field that declares `optionsEndpoint`. `fields` must be a stable (module-level) array. */
function useFieldOptions(fields, enabled) {
  const [options, setOptions] = useState({});
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    for (const f of fields.filter((x) => x.optionsEndpoint)) {
      api
        .get(f.optionsEndpoint, { all: 1, is_active: 1 })
        .then(
          (res) =>
            alive &&
            setOptions((o) => ({
              ...o,
              [f.name]: res.data.map((r) => ({ value: String(r.id), label: f.optionLabel ? f.optionLabel(r) : r.name })),
            })),
        )
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, [fields, enabled]);
  return options;
}

export function FormFields({ fields, values, setValues, errors, options = {} }) {
  const set = (name, val) => setValues((v) => ({ ...v, [name]: val }));
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        if (f.hidden?.(values)) return null;
        const common = {
          label: f.label,
          required: f.required,
          hint: f.hint,
          error: errors?.[f.name],
          className: cx(f.span === 2 || f.type === "textarea" || f.type === "toggle" ? "sm:col-span-2" : ""),
        };
        if (f.type === "toggle") {
          return (
            <div key={f.name} className={common.className}>
              <Toggle label={f.label} hint={f.hint} checked={!!values[f.name]} onChange={(c) => set(f.name, c)} />
            </div>
          );
        }
        if (f.type === "textarea") {
          return <Textarea {...common} key={f.name} value={values[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />;
        }
        if (f.type === "select") {
          return (
            <Select
              {...common}
              key={f.name}
              value={values[f.name] ?? ""}
              placeholder={f.placeholder ?? "Select…"}
              options={f.options ?? options[f.name] ?? []}
              onChange={(e) => set(f.name, e.target.value)}
            />
          );
        }
        return (
          <Input
            {...common}
            key={f.name}
            type={f.type || "text"}
            step={f.step}
            placeholder={f.placeholder}
            value={values[f.name] ?? ""}
            onChange={(e) => set(f.name, e.target.value)}
          />
        );
      })}
    </div>
  );
}

const toFormValues = (fields, row, defaults) => {
  const v = { ...defaults };
  for (const f of fields) {
    const val = row?.[f.name];
    if (row) v[f.name] = f.type === "toggle" ? !!val : val === null || val === undefined ? "" : String(val);
  }
  return v;
};

/**
 * Generic list + create/edit modal for a master table.
 */
export default function MasterPage({
  title,
  description,
  endpoint,
  viewPerms,
  managePerm,
  entityLabel,
  columns,
  fields,
  defaults = { is_active: true },
  searchPlaceholder,
  extraFilters,
  rowActions,
}) {
  return (
    <RequirePermission perms={[...[].concat(viewPerms), managePerm]}>
      <MasterPageInner
        {...{
          title,
          description,
          endpoint,
          managePerm,
          entityLabel,
          columns,
          fields,
          defaults,
          searchPlaceholder,
          extraFilters,
          rowActions,
        }}
      />
    </RequirePermission>
  );
}

function MasterPageInner({
  title,
  description,
  endpoint,
  managePerm,
  entityLabel,
  columns,
  fields,
  defaults,
  searchPlaceholder,
  extraFilters,
  rowActions,
}) {
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const canManage = can(managePerm);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const search = useDebounced(q);
  const list = useApi(endpoint, { q: search, is_active: status, page, ...filters });

  const [editing, setEditing] = useState(null); // null | {} (new) | row
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const options = useFieldOptions(fields, editing !== null);

  const openForm = (row) => {
    setEditing(row ?? {});
    setValues(toFormValues(fields, row, defaults));
    setErrors({});
    setFormError("");
  };

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError("");
    const body = {};
    for (const f of fields) if (!f.hidden?.(values)) body[f.name] = values[f.name];
    if ("is_active" in values) body.is_active = values.is_active;
    try {
      if (editing.id) await api.put(`${endpoint}/${editing.id}`, body);
      else await api.post(endpoint, body);
      toast(`${entityLabel} ${editing.id ? "updated" : "created"}`);
      setEditing(null);
      list.reload();
    } catch (err) {
      setErrors(err.errors);
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(row) {
    const ok = await confirm({
      title: `Delete ${entityLabel.toLowerCase()}?`,
      message: `"${row.name ?? row.code}" will be permanently deleted. If it is already in use, deactivate it instead.`,
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.del(`${endpoint}/${row.id}`);
      toast(`${entityLabel} deleted`);
      list.reload();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  const tableColumns = [
    ...columns,
    ...(columns.some((c) => c.key === "is_active")
      ? []
      : [{ key: "is_active", header: "Status", render: (r) => <ActiveBadge active={r.is_active} /> }]),
    ...(canManage || rowActions
      ? [
          {
            key: "_actions",
            header: "",
            className: "text-right whitespace-nowrap",
            render: (r) => (
              <div className="flex justify-end gap-1">
                {rowActions?.(r, list.reload)}
                {canManage && (
                  <>
                    <Button size="icon" variant="ghost" onClick={() => openForm(r)} aria-label="Edit" title="Edit">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost-danger" onClick={() => remove(r)} aria-label="Delete" title="Delete">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => openForm(null)}>
              Add {entityLabel.toLowerCase()}
            </Button>
          )
        }
      />
      <Card bodyClassName="p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <SearchInput
            value={q}
            onChange={(x) => {
              setQ(x);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full sm:w-72"
          />
          {extraFilters?.(filters, (f) => {
            setFilters(f);
            setPage(1);
          })}
          <select
            className="input w-auto"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Status filter"
          >
            <option value="">All statuses</option>
            <option value="1">Active</option>
            <option value="0">Inactive</option>
          </select>
        </div>
        {list.error && (
          <div className="p-4">
            <ErrorAlert message={list.error} />
          </div>
        )}
        <DataTable
          columns={tableColumns}
          rows={list.data}
          loading={list.loading}
          empty={
            <EmptyState
              title={q || status ? "No matching records" : `No ${title.toLowerCase()} yet`}
              description={canManage && !q && !status ? `Add your first ${entityLabel.toLowerCase()} to get started.` : undefined}
            />
          }
        />
        <Pagination meta={list.meta} onPage={setPage} />
      </Card>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Edit ${entityLabel.toLowerCase()}` : `Add ${entityLabel.toLowerCase()}`}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="master-form" loading={saving}>
              Save
            </Button>
          </>
        }
      >
        <form id="master-form" onSubmit={save} className="space-y-5">
          <ErrorAlert message={formError} />
          <FormFields fields={fields} values={values} setValues={setValues} errors={errors} options={options} />
          {editing?.id && (
            <div className="border-t border-slate-100 pt-4">
              <Toggle
                label="Active"
                hint="Inactive records stay in history but cannot be selected for new work."
                checked={values.is_active}
                onChange={(c) => setValues((v) => ({ ...v, is_active: c }))}
              />
            </div>
          )}
        </form>
      </Modal>
    </>
  );
}
