"use client";

import { MapPin } from "lucide-react";
import MasterPage from "@/components/MasterPage";

const FIELDS = [
  { name: "name", label: "Client name", required: true },
  { name: "company", label: "Company / firm" },
  { name: "mobile", label: "Mobile", type: "tel", required: true },
  { name: "alt_mobile", label: "Alternate mobile", type: "tel" },
  { name: "email", label: "Email", type: "email" },
  { name: "gst_no", label: "GST number" },
  { name: "address", label: "Delivery Address", type: "textarea" },
  { name: "city", label: "City" },
  { name: "state", label: "State" },
  { name: "pincode", label: "Pincode" },
  { name: "notes", label: "Notes", type: "textarea" },
];

const mapUrl = (r) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([r.address, r.city, r.pincode].filter(Boolean).join(", "))}`;

const COLUMNS = [
  {
    key: "name",
    header: "Client",
    render: (r) => (
      <div>
        <div className="font-medium text-slate-900">{r.name}</div>
        {r.company && <div className="text-xs text-slate-500">{r.company}</div>}
      </div>
    ),
  },
  {
    key: "mobile",
    header: "Mobile",
    render: (r) => (
      <a href={`tel:${r.mobile}`} className="text-brand-700 hover:underline">
        {r.mobile}
      </a>
    ),
  },
  { key: "city", header: "City" },
  {
    key: "address",
    header: "Delivery Address",
    className: "max-w-xs",
    render: (r) =>
      r.address ? (
        <a
          href={mapUrl(r)}
          target="_blank"
          rel="noreferrer"
          className="group inline-flex items-start gap-1 text-slate-600 hover:text-brand-700"
        >
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="line-clamp-2">{r.address}</span>
        </a>
      ) : (
        "—"
      ),
  },
];

export default function ClientsPage() {
  return (
    <MasterPage
      title="Clients"
      description="Customer details used for purchase requests and deliveries."
      endpoint="/clients"
      viewPerms="clients.view"
      managePerm="clients.manage"
      entityLabel="Client"
      columns={COLUMNS}
      fields={FIELDS}
      searchPlaceholder="Search name, company, mobile, city…"
    />
  );
}
