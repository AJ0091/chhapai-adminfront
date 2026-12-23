"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  UserRound,
  Package,
  Workflow,
  Users,
  Handshake,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  FileText,
  Factory,
  PackageCheck,
  Truck,
  CalendarClock,
  PauseCircle,
  Undo2,
  ListTodo,
  Inbox,
  Clock,
  RefreshCw,
  IndianRupee,
} from "lucide-react";
import { useApi } from "@/lib/useApi";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import {
  PR_STATUS,
  ACTIVITY_LABEL,
  dueInfo,
  fmtDay,
  fmtTime,
} from "@/lib/status";
import { useAuth } from "@/components/AuthProvider";
import {
  Button,
  Card,
  PageHeader,
  ErrorAlert,
  Spinner,
  Badge,
  cx,
} from "@/components/ui";

const TONES = {
  blue: "bg-brand-50 text-brand-600",
  yellow: "bg-gold-100 text-gold-700",
  red: "bg-red-50 text-red-600",
  green: "bg-emerald-50 text-emerald-600",
  slate: "bg-slate-100 text-slate-600",
  violet: "bg-violet-50 text-violet-600",
};

function Stat({ label, value, icon: Icon, href, tone = "blue", alert }) {
  const body = (
    <div
      className={cx(
        "flex h-full items-center gap-4 rounded-xl border bg-white p-4 shadow-xs transition-shadow hover:shadow-md",
        alert && value > 0 ? "border-red-200" : "border-slate-200",
      )}
    >
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p
          className={cx(
            "text-2xl font-semibold tabular-nums",
            alert && value > 0 ? "text-red-600" : "text-slate-900",
          )}
        >
          {value ?? "—"}
        </p>
        <p className="truncate text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function Section({ title, children, action }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function MyWork({ w }) {
  return (
    <Section
      title="My work"
      action={
        <Link
          href="/my-tasks"
          className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
        >
          Open My Tasks <ArrowRight className="h-4 w-4" />
        </Link>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Jobs waiting for me"
          value={w.total}
          icon={ListTodo}
          href="/my-tasks"
        />
        <Stat
          label="Due today"
          value={w.due_today}
          icon={CalendarClock}
          tone="yellow"
          href="/my-tasks"
        />
        <Stat
          label="Overdue"
          value={w.overdue}
          icon={AlertTriangle}
          tone="red"
          alert
          href="/my-tasks"
        />
        <Stat
          label="Sent back to me"
          value={w.sent_back}
          icon={Undo2}
          tone="red"
          alert
          href="/my-tasks"
        />
        <Stat
          label="Assigned to me"
          value={w.assigned}
          icon={UserRound}
          tone="slate"
        />
        <Stat
          label="In station queue"
          value={w.queue}
          icon={Inbox}
          tone="slate"
        />
        <Stat
          label="With vendor"
          value={w.with_vendor}
          icon={Handshake}
          tone="violet"
        />
        <Stat
          label="Done by me today"
          value={w.done_today}
          icon={CheckCircle2}
          tone="green"
        />
      </div>
    </Section>
  );
}

function Deliveries({ d }) {
  return (
    <Section
      title="Deliveries"
      action={
        <Link
          href="/delivery"
          className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
        >
          Open Delivery <ArrowRight className="h-4 w-4" />
        </Link>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Overdue"
          value={d.overdue}
          icon={AlertTriangle}
          tone="red"
          alert
          href="/delivery"
        />
        <Stat
          label="Deliver today"
          value={d.today}
          icon={CalendarClock}
          tone="yellow"
          href="/delivery"
        />
        <Stat
          label="Tomorrow"
          value={d.tomorrow}
          icon={Clock}
          href="/delivery"
        />
        <Stat
          label="Upcoming"
          value={d.upcoming}
          icon={Truck}
          tone="slate"
          href="/delivery"
        />
        <Stat
          label="Ready to go"
          value={d.ready}
          icon={PackageCheck}
          tone="violet"
          href="/delivery"
        />
        <Stat
          label="Out for delivery"
          value={d.out_for_delivery}
          icon={Truck}
          href="/delivery"
        />
        <Stat
          label="Delivered today"
          value={d.delivered_today}
          icon={CheckCircle2}
          tone="green"
          href="/delivery"
        />
      </div>
    </Section>
  );
}

function Orders({ o }) {
  return (
    <Section
      title="Orders"
      action={
        <Link
          href="/prs"
          className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
        >
          All PRs <ArrowRight className="h-4 w-4" />
        </Link>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Overdue (not delivered)"
          value={o.overdue}
          icon={AlertTriangle}
          tone="red"
          alert
          href="/prs"
        />
        <Stat
          label="Due today"
          value={o.due_today}
          icon={CalendarClock}
          tone="yellow"
          href="/prs"
        />
        <Stat
          label="Due tomorrow"
          value={o.due_tomorrow}
          icon={Clock}
          href="/prs"
        />
        <Stat
          label="Delivered today"
          value={o.delivered_today}
          icon={CheckCircle2}
          tone="green"
          href="/prs?status=delivered"
        />
        <Stat
          label="New (not started)"
          value={o.open}
          icon={FileText}
          tone="slate"
          href="/prs?status=open"
        />
        <Stat
          label="In production"
          value={o.in_progress}
          icon={Factory}
          href="/prs?status=in_progress"
        />
        <Stat
          label="Ready / out for delivery"
          value={o.ready + o.out_for_delivery}
          icon={Truck}
          tone="violet"
          href="/prs?status=ready"
        />
        <Stat
          label="PRs today"
          value={o.created_today}
          icon={FileText}
          tone="green"
          href="/prs"
        />
        <Stat
          label="Jobs on hold"
          value={o.on_hold}
          icon={PauseCircle}
          tone="red"
          alert
        />
        <Stat
          label="Jobs sent back"
          value={o.sent_back}
          icon={Undo2}
          tone="red"
          alert
        />
        <Stat
          label="Jobs with vendors"
          value={o.with_vendors}
          icon={Handshake}
          tone="violet"
        />
        <Stat
          label="Order value today"
          value={fmtMoney(o.value_today)}
          icon={IndianRupee}
          tone="yellow"
        />
      </div>
    </Section>
  );
}

function Pipeline({ stations }) {
  const max = Math.max(1, ...stations.map((s) => s.total));
  return (
    <Card
      title="Work at each station"
      description="Live count of jobs sitting at every station right now."
    >
      <ul className="space-y-2.5">
        {stations.map((s) => (
          <li
            key={s.id}
            className="grid grid-cols-[9rem_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_auto]"
          >
            <span className="truncate text-slate-700">{s.name}</span>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="bg-gold-400"
                style={{ width: `${(s.waiting / max) * 100}%` }}
                title={`${s.waiting} waiting`}
              />
              <div
                className="bg-brand-500"
                style={{ width: `${(s.working / max) * 100}%` }}
                title={`${s.working} working`}
              />
              <div
                className="bg-violet-400"
                style={{ width: `${(s.with_vendor / max) * 100}%` }}
                title={`${s.with_vendor} with vendor`}
              />
            </div>
            <span className="flex items-center gap-1.5">
              <span className="w-6 text-right font-semibold text-slate-900 tabular-nums">
                {s.total}
              </span>
              {s.on_hold > 0 && <Badge color="red">{s.on_hold} hold</Badge>}
              {s.late > 0 && <Badge color="red">{s.late} late</Badge>}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-gold-400" /> Waiting
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-brand-500" /> Working
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-violet-400" /> With vendor
        </span>
      </div>
    </Card>
  );
}

function Urgent({ rows }) {
  return (
    <Card
      title="Needs attention"
      description="Due today or already late, not delivered yet."
      bodyClassName="p-0"
    >
      {rows.length ? (
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => {
            const due = dueInfo(r.delivery_date);
            return (
              <li key={r.id}>
                <Link
                  href={`/prs/${r.id}`}
                  className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50"
                >
                  <span className="rounded-md bg-brand-950 px-2 py-0.5 text-xs font-semibold text-gold-300">
                    {r.pr_no}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {r.client_name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {r.at_stations
                        ? `At ${r.at_stations}`
                        : PR_STATUS[r.status]?.label}{" "}
                      · {fmtDay(r.delivery_date)}{" "}
                      {r.delivery_time && fmtTime(r.delivery_time)}
                    </p>
                  </div>
                  {due && <Badge color={due.color}>{due.label}</Badge>}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="flex items-center gap-2 px-5 py-6 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> Nothing late. All on time.
        </p>
      )}
    </Card>
  );
}

function Recent({ rows }) {
  return (
    <Card title="Latest activity" bodyClassName="p-0">
      {rows.length ? (
        <ul className="divide-y divide-slate-100">
          {rows.map((a) => (
            <li key={a.id} className="px-5 py-2.5 text-sm">
              <Link
                href={`/prs/${a.pr_id}`}
                className="font-medium text-brand-700 hover:underline"
              >
                {a.pr_no}
              </Link>{" "}
              <span className="text-slate-700">
                {ACTIVITY_LABEL[a.action] ?? a.action}
                {a.to_station && ` → ${a.to_station}`}
                {a.to_user && ` (${a.to_user})`}
              </span>
              <p className="truncate text-xs text-slate-500">
                {a.product_name} · {a.by_user ?? "System"} ·{" "}
                {fmtDateTime(a.created_at)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 py-6 text-sm text-slate-500">No activity yet.</p>
      )}
    </Card>
  );
}

function Setup({ m, can }) {
  const items = [
    {
      ok: m.stations > 0,
      text: "Create stations (Design, Printing, Lamination, Cutting, Packing, Delivery…)",
      href: "/stations",
      perm: "stations.manage",
    },
    {
      ok: m.products > 0,
      text: "Add products and sub-products",
      href: "/products",
      perm: "products.manage",
    },
    {
      ok: m.products > 0 && m.products_without_price === 0,
      text: m.products_without_price
        ? `${m.products_without_price} product(s) still need a price`
        : "Set prices for every product",
      href: "/products",
      perm: "prices.manage",
    },
    {
      ok: m.products > 0 && m.products_without_flow === 0,
      text: m.products_without_flow
        ? `${m.products_without_flow} product(s) still need a station flow`
        : "Set a station flow for every product",
      href: "/products",
      perm: "workflow_mapping.manage",
    },
    {
      ok: m.vendors > 0,
      text: "Add outsource vendors with their codes",
      href: "/vendors",
      perm: "vendors.manage",
    },
    {
      ok: m.users > 1,
      text: "Add staff and assign them to stations",
      href: "/users",
      perm: "users.manage",
    },
  ].filter((s) => can(s.perm) && !s.ok);
  return (
    <Section title="Setup">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat
          label="Active clients"
          value={m.clients}
          icon={UserRound}
          href={can("clients.view", "clients.manage") ? "/clients" : undefined}
        />
        <Stat
          label="Active products"
          value={m.products}
          icon={Package}
          tone="yellow"
          href={
            can("products.view", "products.manage") ? "/products" : undefined
          }
        />
        <Stat
          label="Stations"
          value={m.stations}
          icon={Workflow}
          tone="red"
          href={can("stations.manage") ? "/stations" : undefined}
        />
        <Stat
          label="Active users"
          value={m.users}
          icon={Users}
          tone="green"
          href={can("users.view", "users.manage") ? "/users" : undefined}
        />
        <Stat
          label="Outsource vendors"
          value={m.vendors}
          icon={Handshake}
          tone="violet"
          href={can("vendors.view", "vendors.manage") ? "/vendors" : undefined}
        />
      </div>
      {items.length > 0 && (
        <Card className="mt-4" title="Still to set up">
          <ul className="divide-y divide-slate-100">
            {items.map((s) => (
              <li key={s.text}>
                <Link
                  href={s.href}
                  className="group flex items-center gap-3 py-3"
                >
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  <span className="flex-1 text-sm text-slate-800">
                    {s.text}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-brand-600" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Section>
  );
}

export default function DashboardPage() {
  const { user, can } = useAuth();
  const { data, loading, error, reload } = useApi(
    "/dashboard/summary",
    undefined,
    { enabled: can("dashboard.view") },
  );

  // live counts: refresh every 30 seconds while the page is open
  useEffect(() => {
    const t = setInterval(reload, 30000);
    return () => clearInterval(t);
  }, [reload]);

  const nothing =
    data && !data.orders && !data.my_work && !data.delivery && !data.masters;

  return (
    <>
      <PageHeader
        title={`Welcome, ${user.name.split(" ")[0]}`}
        description={`${user.role.name} · ${new Intl.DateTimeFormat("en-IN", { dateStyle: "full" }).format(new Date())}`}
        actions={
          can("pr.create") ? (
            <Link href="/prs/new">
              <Button icon={FileText}>New PR</Button>
            </Link>
          ) : (
            <Button
              variant="secondary"
              icon={RefreshCw}
              onClick={reload}
              loading={loading && !!data}
            >
              Refresh
            </Button>
          )
        }
      />
      <ErrorAlert message={error} />
      {loading && !data && (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )}
      {data && (
        <div className="space-y-8">
          {data.my_work && <MyWork w={data.my_work} />}
          {data.delivery && !data.orders && <Deliveries d={data.delivery} />}
          {data.orders && <Orders o={data.orders} />}
          {(data.urgent || data.stations) && (
            <div className="grid gap-6 xl:grid-cols-2">
              {data.urgent && <Urgent rows={data.urgent} />}
              {data.stations && <Pipeline stations={data.stations} />}
            </div>
          )}
          {data.delivery && data.orders && <Deliveries d={data.delivery} />}
          {data.recent && <Recent rows={data.recent} />}
          {data.masters && <Setup m={data.masters} can={can} />}
          {nothing && (
            <Card>
              <p className="py-6 text-center text-sm text-slate-500">
                You are not assigned to any station yet. Ask an admin to add
                you.
              </p>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
