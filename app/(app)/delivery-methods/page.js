"use client";

import MasterPage from "@/components/MasterPage";
import { Badge } from "@/components/ui";

const FIELDS = [
  { name: "name", label: "Method name", required: true, placeholder: "e.g. Bus, Rapido, Courier" },
  { name: "sort_order", label: "Display order", type: "number" },
  { name: "requires_city", label: "Needs destination city", type: "toggle", hint: "For outstation methods like Bus or Courier" },
  { name: "requires_delivery_boy", label: "Handled by our delivery boy", type: "toggle", hint: "Shows on the Delivery Boy dashboard" },
];
const COLUMNS = [
  { key: "name", header: "Method", className: "font-medium text-slate-900" },
  {
    key: "flags",
    header: "Needs",
    render: (r) => (
      <div className="flex gap-1.5">
        {r.requires_city ? <Badge color="purple">Destination city</Badge> : null}
        {r.requires_delivery_boy ? <Badge color="blue">Delivery boy</Badge> : null}
        {!r.requires_city && !r.requires_delivery_boy && <span className="text-slate-400">—</span>}
      </div>
    ),
  },
  { key: "sort_order", header: "Order" },
];

export default function DeliveryMethodsPage() {
  return (
    <MasterPage
      title="Delivery Methods"
      description="How finished jobs reach the client."
      endpoint="/delivery-methods"
      viewPerms="delivery_methods.manage"
      managePerm="delivery_methods.manage"
      entityLabel="Delivery method"
      columns={COLUMNS}
      fields={FIELDS}
      defaults={{ is_active: true, sort_order: "0", requires_city: false, requires_delivery_boy: false }}
    />
  );
}
