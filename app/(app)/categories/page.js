"use client";

import MasterPage from "@/components/MasterPage";

const FIELDS = [
  { name: "name", label: "Category name", required: true, placeholder: "e.g. Cards, Large Format, Stationery" },
  { name: "sort_order", label: "Display order", type: "number", hint: "Lower numbers show first" },
  { name: "description", label: "Description", type: "textarea" },
];
const COLUMNS = [
  { key: "name", header: "Category", className: "font-medium text-slate-900" },
  { key: "description", header: "Description" },
  { key: "sort_order", header: "Order" },
];

export default function CategoriesPage() {
  return (
    <MasterPage
      title="Product Categories"
      description="Top-level groups for your products."
      endpoint="/categories"
      viewPerms="products.view"
      managePerm="products.manage"
      entityLabel="Category"
      columns={COLUMNS}
      fields={FIELDS}
      defaults={{ is_active: true, sort_order: "0" }}
    />
  );
}
