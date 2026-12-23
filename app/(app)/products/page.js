"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, CornerDownRight, AlertTriangle } from "lucide-react";
import { useApi, useDebounced } from "@/lib/useApi";
import { useAuth, RequirePermission } from "@/components/AuthProvider";
import { Button, Card, PageHeader, ErrorAlert, ActiveBadge, Badge, EmptyState } from "@/components/ui";
import { DataTable, SearchInput } from "@/components/ui/table";
import ProductFormModal from "@/components/ProductFormModal";

function ProductsInner() {
  const { can } = useAuth();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [adding, setAdding] = useState(false);
  const search = useDebounced(q);
  const list = useApi("/products", { all: 1, q: search, category_id: category, is_active: status });
  const categories = useApi("/categories", { all: 1 });

  const columns = [
    {
      key: "name",
      header: "Product",
      render: (r) => (
        <div className={r.parent_id ? "flex items-start gap-2 pl-5" : ""}>
          {r.parent_id && <CornerDownRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />}
          <div>
            <Link
              href={`/products/${r.id}`}
              className="font-medium text-slate-900 hover:text-brand-700"
              onClick={(e) => e.stopPropagation()}
            >
              {r.name}
            </Link>
            {r.code && <div className="font-mono text-xs text-slate-400">{r.code}</div>}
          </div>
        </div>
      ),
    },
    { key: "category_name", header: "Category" },
    {
      key: "setup",
      header: "Setup",
      render: (r) =>
        r.child_count > 0 ? (
          <span className="text-xs text-slate-500">
            {r.child_count} sub-product{r.child_count === 1 ? "" : "s"}
          </span>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {r.slab_count > 0 ? (
              <Badge color="green">
                {r.slab_count} price slab{r.slab_count === 1 ? "" : "s"}
              </Badge>
            ) : (
              <Badge color="amber">
                <AlertTriangle className="h-3 w-3" /> No price
              </Badge>
            )}
            {r.station_count > 0 ? (
              <Badge color="blue">
                {r.station_count} station{r.station_count === 1 ? "" : "s"}
              </Badge>
            ) : (
              <Badge color="amber">
                <AlertTriangle className="h-3 w-3" /> No flow
              </Badge>
            )}
          </div>
        ),
    },
    { key: "unit", header: "Unit" },
    { key: "is_active", header: "Status", render: (r) => <ActiveBadge active={r.is_active} /> },
  ];

  return (
    <>
      <PageHeader
        title="Products & Pricing"
        description="Main products, their sub-products, price slabs and station flow."
        actions={
          can("products.manage") && (
            <Button icon={Plus} onClick={() => setAdding(true)}>
              Add product
            </Button>
          )
        }
      />
      <Card bodyClassName="p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <SearchInput value={q} onChange={setQ} placeholder="Search products…" className="w-full sm:w-72" />
          <select className="input w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category filter">
            <option value="">All categories</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
            <option value="">All statuses</option>
            <option value="1">Active</option>
            <option value="0">Inactive</option>
          </select>
        </div>
        <ErrorAlert message={list.error} />
        <DataTable
          columns={columns}
          rows={list.data}
          loading={list.loading}
          onRowClick={(r) => router.push(`/products/${r.id}`)}
          empty={
            <EmptyState
              title="No products yet"
              description={
                categories.data?.length === 0
                  ? "Create a product category first, then add products."
                  : "Add a product like Visiting Card, then its sub-products."
              }
              action={
                categories.data?.length === 0 && can("products.manage") ? (
                  <Link href="/categories">
                    <Button variant="secondary">Go to categories</Button>
                  </Link>
                ) : null
              }
            />
          }
        />
      </Card>
      {adding && <ProductFormModal onClose={() => setAdding(false)} onSaved={(p) => router.push(`/products/${p.id}`)} />}
    </>
  );
}

export default function ProductsPage() {
  return (
    <RequirePermission perms={["products.view", "products.manage"]}>
      <ProductsInner />
    </RequirePermission>
  );
}
