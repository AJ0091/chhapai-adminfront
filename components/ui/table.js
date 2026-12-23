"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cx, Spinner, EmptyState } from "./index";

/**
 * columns: [{ key, header, render?(row), className?, headerClassName? }]
 */
export function DataTable({ columns, rows, loading, empty, rowKey = "id", onRowClick }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50/80">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cx(
                  "px-4 py-2.5 text-left text-xs font-semibold tracking-wide whitespace-nowrap text-slate-500 uppercase",
                  c.headerClassName,
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows?.map((row) => (
            <tr
              key={row[rowKey]}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cx("transition-colors hover:bg-slate-50/70", onRowClick && "cursor-pointer")}
            >
              {columns.map((c) => (
                <td key={c.key} className={cx("px-4 py-3 align-middle text-slate-700", c.className)}>
                  {c.render ? c.render(row) : (row[c.key] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {loading && (
        <div className={cx("flex items-center justify-center", rows?.length ? "absolute inset-0 bg-white/60" : "py-14")}>
          <Spinner />
        </div>
      )}
      {!loading && !rows?.length && (empty ?? <EmptyState title="No records found" />)}
    </div>
  );
}

export function Pagination({ meta, onPage }) {
  if (!meta || meta.total <= meta.limit) {
    return meta ? <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">{meta.total} record(s)</div> : null;
  }
  const pages = Math.ceil(meta.total / meta.limit);
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.total, meta.page * meta.limit);
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm">
      <span className="text-xs text-slate-500">
        {from}–{to} of {meta.total}
      </span>
      <div className="flex items-center gap-1">
        <button
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          disabled={meta.page <= 1}
          onClick={() => onPage(meta.page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-2 text-xs text-slate-600">
          Page {meta.page} / {pages}
        </span>
        <button
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          disabled={meta.page >= pages}
          onClick={() => onPage(meta.page + 1)}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search…", className }) {
  return (
    <div className={cx("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input type="search" className="input pl-9" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
