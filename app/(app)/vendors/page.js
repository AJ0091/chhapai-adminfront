"use client";

import MasterPage from "@/components/MasterPage";

const FIELDS = [
  {
    name: "code",
    label: "Vendor code",
    required: true,
    placeholder: "e.g. OS-01",
    hint: "Designers see only this code, never the vendor's name or contact details.",
  },
  { name: "name", label: "Vendor / firm name", required: true },
  { name: "email", label: "Email", type: "email", required: true, hint: "Job files are emailed here." },
  { name: "mobile", label: "Mobile", type: "tel" },
  { name: "services", label: "Services", placeholder: "e.g. Offset printing, Foil, Spot UV", span: 2 },
  { name: "address", label: "Address", type: "textarea" },
];
const COLUMNS = [
  {
    key: "code",
    header: "Code",
    render: (r) => <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">{r.code}</span>,
  },
  { key: "name", header: "Vendor", className: "font-medium text-slate-900" },
  {
    key: "contact",
    header: "Contact",
    render: (r) => (
      <div className="text-xs leading-5">
        <div>{r.email}</div>
        <div className="text-slate-500">{r.mobile || ""}</div>
      </div>
    ),
  },
  { key: "services", header: "Services" },
];

export default function VendorsPage() {
  return (
    <MasterPage
      title="Outsource Vendors"
      description="External vendors for work that is not done in-house. Designers pick vendors by code only."
      endpoint="/vendors"
      viewPerms="vendors.view"
      managePerm="vendors.manage"
      entityLabel="Vendor"
      columns={COLUMNS}
      fields={FIELDS}
      searchPlaceholder="Search code, name, mobile…"
    />
  );
}
