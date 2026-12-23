"use client";

import MasterPage from "@/components/MasterPage";

const FIELDS = [
  { name: "name", label: "Department name", required: true, span: 2 },
  { name: "description", label: "Description", type: "textarea" },
];
const COLUMNS = [
  { key: "name", header: "Department", className: "font-medium text-slate-900" },
  { key: "description", header: "Description" },
];

export default function DepartmentsPage() {
  return (
    <MasterPage
      title="Departments"
      description="Group staff and stations, e.g. Design, Printing, Finishing, Dispatch."
      endpoint="/departments"
      viewPerms={["users.view", "stations.manage"]}
      managePerm="departments.manage"
      entityLabel="Department"
      columns={COLUMNS}
      fields={FIELDS}
    />
  );
}
