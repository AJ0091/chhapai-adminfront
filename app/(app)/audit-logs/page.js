"use client";

import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useApi } from "@/lib/useApi";
import { fmtDateTime, titleCase } from "@/lib/format";
import { RequirePermission } from "@/components/AuthProvider";
import { Card, PageHeader, ErrorAlert, Badge, Spinner, EmptyState } from "@/components/ui";
import { Pagination } from "@/components/ui/table";

const ACTION_COLOR = { create: "green", update: "blue", delete: "red", login: "gray", login_failed: "amber" };

function Values({ title, json }) {
  if (!json) return null;
  let obj;
  try {
    obj = JSON.parse(json);
  } catch {
    return <pre className="text-xs">{json}</pre>;
  }
  return (
    <div className="min-w-0 flex-1">
      <p className="mb-1 text-xs font-semibold text-slate-500 uppercase">{title}</p>
      <pre className="overflow-x-auto rounded-md bg-white p-3 text-xs leading-5 text-slate-700 ring-1 ring-slate-200">
        {JSON.stringify(obj, null, 2)}
      </pre>
    </div>
  );
}

function AuditInner() {
  const [filters, setFilters] = useState({ entity: "", action: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const list = useApi("/audit-logs", { ...filters, page });
  const entities = useApi("/audit-logs/entities");
  const set = (k) => (e) => {
    setFilters({ ...filters, [k]: e.target.value });
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Audit Logs" description="Every change made in the system: who did what, and when." />
      <Card bodyClassName="p-0">
        <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 p-4">
          <select className="input w-auto" value={filters.entity} onChange={set("entity")} aria-label="Entity">
            <option value="">All records</option>
            {entities.data?.map((e) => (
              <option key={e} value={e}>
                {titleCase(e)}
              </option>
            ))}
          </select>
          <select className="input w-auto" value={filters.action} onChange={set("action")} aria-label="Action">
            <option value="">All actions</option>
            {[
              "create",
              "update",
              "delete",
              "update_prices",
              "update_workflow",
              "update_permissions",
              "update_staff",
              "login",
              "login_failed",
              "change_password",
            ].map((a) => (
              <option key={a} value={a}>
                {titleCase(a)}
              </option>
            ))}
          </select>
          <label className="text-xs text-slate-500">
            From
            <input type="date" className="input mt-1" value={filters.from} onChange={set("from")} />
          </label>
          <label className="text-xs text-slate-500">
            To
            <input type="date" className="input mt-1" value={filters.to} onChange={set("to")} />
          </label>
        </div>
        <ErrorAlert message={list.error} />
        {list.loading && !list.data ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : !list.data?.length ? (
          <EmptyState title="No log entries" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="w-8 px-4 py-2.5" />
                  <th className="px-4 py-2.5">When</th>
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Record</th>
                  <th className="px-4 py-2.5">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.data.map((r) => {
                  const hasDetail = r.old_values || r.new_values;
                  return (
                    <Fragment key={r.id}>
                      <tr
                        className={hasDetail ? "cursor-pointer hover:bg-slate-50" : ""}
                        onClick={() => hasDetail && setOpen(open === r.id ? null : r.id)}
                      >
                        <td className="px-4 py-2.5 text-slate-400">
                          {hasDetail && (open === r.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />)}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-slate-600">{fmtDateTime(r.created_at)}</td>
                        <td className="px-4 py-2.5">{r.user_name ?? <span className="text-slate-400">System</span>}</td>
                        <td className="px-4 py-2.5">
                          <Badge color={ACTION_COLOR[r.action] ?? "purple"}>{titleCase(r.action)}</Badge>
                        </td>
                        <td className="px-4 py-2.5">
                          {titleCase(r.entity)}
                          {r.entity_id ? <span className="text-slate-400"> #{r.entity_id}</span> : null}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{r.ip_address}</td>
                      </tr>
                      {open === r.id && (
                        <tr>
                          <td colSpan={6} className="bg-slate-50 px-4 py-4">
                            <div className="flex flex-col gap-4 md:flex-row">
                              <Values title="Before" json={r.old_values} />
                              <Values title="After" json={r.new_values} />
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={list.meta} onPage={setPage} />
      </Card>
    </>
  );
}

export default function AuditLogsPage() {
  return (
    <RequirePermission perms={["audit.view"]}>
      <AuditInner />
    </RequirePermission>
  );
}
