"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Trash2, Plus, CornerDownRight, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth, RequirePermission } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import { Button, Card, PageHeader, PageLoader, ErrorAlert, ActiveBadge, Badge, EmptyState, cx } from "@/components/ui";
import ProductFormModal from "@/components/ProductFormModal";
import PricingTab from "./PricingTab";
import WorkflowTab from "./WorkflowTab";

function Overview({ product }) {
  const rows = [
    ["Category", product.category_name],
    ["Main product", product.parent_name ?? "— (this is a main product)"],
    ["Code", product.code ?? "—"],
    ["Unit", product.unit],
    ["Description", product.description ?? "—"],
  ];
  return (
    <Card>
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {rows.map(([k, val]) => (
          <div key={k}>
            <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{k}</dt>
            <dd className="mt-1 text-sm text-slate-800">{val}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function SubProducts({ product, onAdd }) {
  const { can } = useAuth();
  return (
    <Card
      title="Sub-products"
      description="Variants with their own price and station flow, e.g. Laminated, Spot UV, Foil."
      actions={
        can("products.manage") && (
          <Button size="sm" icon={Plus} onClick={onAdd}>
            Add sub-product
          </Button>
        )
      }
      bodyClassName="p-0"
    >
      {product.children.length ? (
        <ul className="divide-y divide-slate-100">
          {product.children.map((c) => (
            <li key={c.id}>
              <Link href={`/products/${c.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-slate-50">
                <CornerDownRight className="h-4 w-4 text-slate-300" />
                <span className="flex-1 font-medium text-slate-800">{c.name}</span>
                {c.slab_count > 0 ? (
                  <Badge color="green">
                    {c.slab_count} price slab{c.slab_count === 1 ? "" : "s"}
                  </Badge>
                ) : (
                  <Badge color="amber">
                    <AlertTriangle className="h-3 w-3" /> No price
                  </Badge>
                )}
                {c.station_count > 0 ? (
                  <Badge color="blue">{c.station_count} stations</Badge>
                ) : (
                  <Badge color="amber">
                    <AlertTriangle className="h-3 w-3" /> No flow
                  </Badge>
                )}
                <ActiveBadge active={c.is_active} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No sub-products"
          description="Without sub-products, this product is sold directly with its own price and flow."
        />
      )}
    </Card>
  );
}

function ProductDetailInner({ id }) {
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const router = useRouter();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("overview");
  const [editing, setEditing] = useState(false);
  const [addingChild, setAddingChild] = useState(false);

  const [version, setVersion] = useState(0);
  const load = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    api
      .get(`/products/${id}`)
      .then((res) => {
        if (!alive) return;
        setProduct(res.data);
        setError("");
      })
      .catch((err) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, [id, version]);

  if (!product) return error ? <ErrorAlert message={error} /> : <PageLoader />;

  const isGroup = product.children.length > 0;
  const tabs = [
    { key: "overview", label: "Overview" },
    ...(!product.parent_id ? [{ key: "children", label: `Sub-products (${product.children.length})` }] : []),
    ...(!isGroup && (can("prices.view") || can("prices.manage")) ? [{ key: "pricing", label: "Pricing" }] : []),
    ...(!isGroup ? [{ key: "workflow", label: "Station flow" }] : []),
  ];
  const activeTab = tabs.some((t) => t.key === tab) ? tab : "overview";

  async function remove() {
    const ok = await confirm({
      title: "Delete product?",
      message: `"${product.name}" will be deleted. Products with price history can only be deactivated.`,
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.del(`/products/${product.id}`);
      toast("Product deleted");
      router.push(product.parent_id ? `/products/${product.parent_id}` : "/products");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return (
    <>
      <PageHeader
        title={product.name}
        description={product.parent_name ? `Sub-product of ${product.parent_name} · ${product.category_name}` : product.category_name}
        actions={
          can("products.manage") && (
            <>
              <Button variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>
                Edit
              </Button>
              <Button variant="ghost-danger" icon={Trash2} onClick={remove}>
                Delete
              </Button>
            </>
          )
        }
      >
        <Link
          href={product.parent_id ? `/products/${product.parent_id}` : "/products"}
          className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> {product.parent_name ?? "All products"}
        </Link>
        <div className="mb-1">
          <ActiveBadge active={product.is_active} />
        </div>
      </PageHeader>

      {isGroup && (
        <div className="mb-4 rounded-lg border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-800">
          This product has sub-products. Set prices and station flow on each sub-product.
        </div>
      )}

      <div className="mb-5 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cx(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap",
              activeTab === t.key ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && <Overview product={product} />}
      {activeTab === "children" && <SubProducts product={product} onAdd={() => setAddingChild(true)} />}
      {activeTab === "pricing" && <PricingTab key={product.id} product={product} onChanged={load} />}
      {activeTab === "workflow" && <WorkflowTab key={product.id} product={product} onChanged={load} />}

      {editing && <ProductFormModal product={product} onClose={() => setEditing(false)} onSaved={load} />}
      {addingChild && (
        <ProductFormModal presetParent={product} onClose={() => setAddingChild(false)} onSaved={(p) => router.push(`/products/${p.id}`)} />
      )}
    </>
  );
}

export default function ProductDetail({ id }) {
  return (
    <RequirePermission perms={["products.view", "products.manage"]}>
      <ProductDetailInner id={id} />
    </RequirePermission>
  );
}
