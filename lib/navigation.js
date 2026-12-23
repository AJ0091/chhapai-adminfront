import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Building2,
  UserRound,
  Tags,
  Package,
  Workflow,
  Truck,
  Handshake,
  ScrollText,
  FileText,
  ListTodo,
  PackageCheck,
} from "lucide-react";

// `perms`: shown when the user has ANY of these permissions; null = everyone who is logged in
export const NAV = [
  {
    section: "Overview",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        perms: ["dashboard.view"],
      },
      { href: "/my-tasks", label: "My Tasks", icon: ListTodo, perms: null },
    ],
  },
  {
    section: "Business",
    items: [
      {
        href: "/prs",
        label: "Purchase Requests",
        icon: FileText,
        perms: ["pr.view", "pr.create"],
      },
      {
        href: "/delivery",
        label: "Delivery",
        icon: PackageCheck,
        perms: ["delivery.view"],
      },
      {
        href: "/clients",
        label: "Clients",
        icon: UserRound,
        perms: ["clients.view", "clients.manage"],
      },
    ],
  },
  {
    section: "Products",
    items: [
      {
        href: "/categories",
        label: "Categories",
        icon: Tags,
        perms: ["products.manage"],
      },
      {
        href: "/products",
        label: "Products & Pricing",
        icon: Package,
        perms: ["products.view", "products.manage"],
      },
    ],
  },
  {
    section: "Workflow Setup",
    items: [
      {
        href: "/stations",
        label: "Stations",
        icon: Workflow,
        perms: ["stations.manage"],
      },
      {
        href: "/vendors",
        label: "Outsource Vendors",
        icon: Handshake,
        perms: ["vendors.view", "vendors.manage"],
      },
      {
        href: "/delivery-methods",
        label: "Delivery Methods",
        icon: Truck,
        perms: ["delivery_methods.manage"],
      },
    ],
  },
  {
    section: "Administration",
    items: [
      {
        href: "/users",
        label: "Users & Staff",
        icon: Users,
        perms: ["users.view", "users.manage"],
      },
      {
        href: "/departments",
        label: "Departments",
        icon: Building2,
        perms: ["departments.manage"],
      },
      {
        href: "/roles",
        label: "Roles & Permissions",
        icon: ShieldCheck,
        perms: ["roles.manage"],
      },
      {
        href: "/audit-logs",
        label: "Audit Logs",
        icon: ScrollText,
        perms: ["audit.view"],
      },
    ],
  },
];
