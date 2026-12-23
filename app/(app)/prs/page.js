"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useApi, useDebounced } from "@/lib/useApi";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { PR_STATUS, dueInfo, fmtDay, fmtTime } from "@/lib/status";
import { useAuth, RequirePermission } from "@/components/AuthProvider";
import {
  Button,
  Card,
  PageHeader,
  ErrorAlert,
  Badge,
  EmptyState,
} from "@/components/ui";
import { DataTable, Pagination, SearchInput } from "@/components/ui/table";

function PrListInner() {
  const { can } = useAuth();
  const router = useRouter();
  const [q, setQ] = useState("");
  // dashboard tiles link here with ?status=…; this page only renders in the browser (after login)
  const [status, setStatus] = useState(() =>
    typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("status") ?? ""),
  );
  const [page, setPage] = useState(1);
  const search = useDebounced(q);
  const list = useApi("/prs", { q: search, status, page });

  const columns = [
    {
      key: "pr_no",
      header: "PR",
      render: (r) => (
        <div>
          <Link
            href={`/prs/${r.id}`}
            className="font-semibold text-brand-700 hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {r.pr_no}
          </Link>
          <div className="text-xs text-slate-400">
            {fmtDateTime(r.created_at)}
          </div>
        </div>
      ),
    },
    {
      key: "client",
      header: "Client",
      render: (r) => (
        <div>
          <div className="font-medium text-slate-900">{r.client_name}</div>
          <div className="text-xs text-slate-500">{r.client_mobile}</div>
        </div>
      ),
    },
    {
      key: "items_summary",
      header: "Products",
      className: "max-w-xs",
      render: (r) => (
        <span className="line-clamp-2 text-slate-600">{r.items_summary}</span>
      ),
    },
    {
      key: "delivery",
      header: "Delivery",
      render: (r) => {
        const due = !["delivered", "cancelled"].includes(r.status)
          ? dueInfo(r.delivery_date)
          : null;
        return (
          <div className="space-y-1 whitespace-nowrap">
            <div className="text-slate-800">
              {fmtDay(r.delivery_date)}{" "}
              {r.delivery_time && (
                <span className="text-slate-500">
                  {fmtTime(r.delivery_time)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500">
                {r.delivery_method}
                {r.destination_city ? ` → ${r.destination_city}` : ""}
              </span>
              {due && <Badge color={due.color}>{due.label}</Badge>}
            </div>
          </div>
        );
      },
    },
    {
      key: "total_amount",
      header: "Amount",
      className: "text-right font-medium tabular-nums",
      headerClassName: "text-right",
      render: (r) => fmtMoney(r.total_amount),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge color={PR_STATUS[r.status]?.color}>
          {PR_STATUS[r.status]?.label}
        </Badge>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Purchase Requests"
        description="Every order with its products, delivery and progress."
        actions={
          can("pr.create") && (
            <Link href="/prs/new">
              <Button icon={Plus}>New PR</Button>
            </Link>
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
            placeholder="Search PR no, client, mobile…"
            className="w-full sm:w-72"
          />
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
            {Object.entries(PR_STATUS).map(([k, s]) => (
              <option key={k} value={k}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <ErrorAlert message={list.error} />
        <DataTable
          columns={columns}
          rows={list.data}
          loading={list.loading}
          onRowClick={(r) => router.push(`/prs/${r.id}`)}
          empty={
            <EmptyState
              title={
                q || status
                  ? "No matching purchase requests"
                  : "No purchase requests yet"
              }
              action={
                can("pr.create") && !q && !status ? (
                  <Link href="/prs/new">
                    <Button icon={Plus}>Create the first PR</Button>
                  </Link>
                ) : null
              }
            />
          }
        />
        <Pagination meta={list.meta} onPage={setPage} />
      </Card>
    </>
  );
}

export default function PrListPage() {
  return (
    <RequirePermission perms={["pr.view", "pr.create"]}>
      <PrListInner />
    </RequirePermission>
  );
}
