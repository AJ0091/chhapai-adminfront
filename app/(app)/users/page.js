"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, KeySquare } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, useDebounced } from "@/lib/useApi";
import { fmtDateTime } from "@/lib/format";
import { useAuth, RequirePermission } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import { Button, Card, PageHeader, Modal, Input, Select, Toggle, ErrorAlert, ActiveBadge, Badge, Spinner } from "@/components/ui";
import { DataTable, Pagination, SearchInput } from "@/components/ui/table";
import PermissionChecklist from "@/components/PermissionChecklist";

const ROLE_COLOR = {
  super_admin: "red",
  admin: "purple",
  designer: "blue",
  inhouse_staff: "green",
  outsource_staff: "amber",
  delivery_boy: "gray",
};
const PRIVILEGED = ["super_admin", "admin"];

function UserForm({ user, roles, departments, onClose, onSaved }) {
  const { user: me } = useAuth();
  const { toast } = useFeedback();
  const isEdit = !!user?.id;
  const [v, setV] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    mobile: user?.mobile ?? "",
    password: "",
    role_id: user?.role_id ? String(user.role_id) : "",
    department_id: user?.department_id ? String(user.department_id) : "",
    is_active: user ? !!user.is_active : true,
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  const roleOptions = roles
    .filter((r) => me.isSuperAdmin || !PRIVILEGED.includes(r.code))
    .map((r) => ({ value: String(r.id), label: r.name }));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setError("");
    try {
      const body = { ...v };
      if (isEdit && !body.password) delete body.password;
      if (isEdit) await api.put(`/users/${user.id}`, body);
      else await api.post("/users", body);
      toast(isEdit ? "User updated" : "User created");
      onSaved();
      onClose();
    } catch (err) {
      setErrors(err.errors);
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? "Edit user" : "Add user"}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="user-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} className="space-y-5">
        <ErrorAlert message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" required value={v.name} error={errors.name} onChange={set("name")} />
          <Input label="Email (login id)" type="email" required value={v.email} error={errors.email} onChange={set("email")} />
          <Input label="Mobile" type="tel" value={v.mobile} error={errors.mobile} onChange={set("mobile")} />
          <Input
            label={isEdit ? "New password" : "Password"}
            type="password"
            autoComplete="new-password"
            required={!isEdit}
            value={v.password}
            error={errors.password}
            hint={isEdit ? "Leave blank to keep the current password. Changing it logs the user out." : "At least 8 characters"}
            onChange={set("password")}
          />
          <Select
            label="Role"
            required
            value={v.role_id}
            error={errors.role_id}
            options={roleOptions}
            placeholder="Select role…"
            onChange={set("role_id")}
          />
          <Select
            label="Department"
            value={v.department_id}
            error={errors.department_id}
            options={departments.map((d) => ({ value: String(d.id), label: d.name }))}
            placeholder="None"
            onChange={set("department_id")}
          />
        </div>
        {isEdit && user.id !== me.id && (
          <div className="border-t border-slate-100 pt-4">
            <Toggle
              label="Active"
              hint="Inactive users cannot log in."
              checked={v.is_active}
              onChange={(c) => setV({ ...v, is_active: c })}
            />
          </div>
        )}
      </form>
    </Modal>
  );
}

/** Extra permissions on top of (or removed from) what the user's role gives. */
function UserPermissionsModal({ user, onClose }) {
  const { user: me } = useAuth();
  const { toast } = useFeedback();
  const [data, setData] = useState(null);
  const [state, setState] = useState({}); // code -> "grant" | "revoke" | undefined
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/roles/permissions"), api.get("/roles"), api.get(`/users/${user.id}`)])
      .then(([p, r, u]) => {
        const role = r.data.find((x) => x.id === u.data.role_id);
        const s = {};
        for (const o of u.data.permission_overrides) s[o.code] = o.granted ? "grant" : "revoke";
        setData({ permissions: p.data, rolePerms: new Set(role?.permissions ?? []), roleName: role?.name });
        setState(s);
      })
      .catch((err) => setError(err.message));
  }, [user.id]);

  const effective = (code) => (state[code] === "grant" ? true : state[code] === "revoke" ? false : data.rolePerms.has(code));
  const toggle = (code) => {
    const fromRole = data.rolePerms.has(code);
    const next = !effective(code);
    setState((s) => {
      const n = { ...s };
      if (next === fromRole) delete n[code];
      else n[code] = next ? "grant" : "revoke";
      return n;
    });
  };

  async function save() {
    setSaving(true);
    try {
      const entries = Object.entries(state);
      await api.put(`/users/${user.id}/permissions`, {
        grants: entries.filter(([, x]) => x === "grant").map(([c]) => c),
        revokes: entries.filter(([, x]) => x === "revoke").map(([c]) => c),
      });
      toast("User permissions saved");
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={`Permissions for ${user.name}`}
      description={
        data ? `Ticked items come from the ${data.roleName} role unless marked. Changes here apply to this user only.` : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} disabled={!data}>
            Save
          </Button>
        </>
      }
    >
      <ErrorAlert message={error} />
      {!data ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        <PermissionChecklist
          permissions={data.permissions}
          checked={effective}
          onToggle={toggle}
          disabled={(c) => !me.isSuperAdmin && !me.permissions.includes(c) && !effective(c)}
          renderExtra={(c) =>
            state[c] === "grant" ? <Badge color="green">Extra</Badge> : state[c] === "revoke" ? <Badge color="red">Removed</Badge> : null
          }
        />
      )}
    </Modal>
  );
}

function UsersInner() {
  const { can, user: me } = useAuth();
  const canManage = can("users.manage");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const search = useDebounced(q);
  const list = useApi("/users", { q: search, role, is_active: status, page });
  const roles = useApi("/roles");
  const departments = useApi("/departments", { all: 1, is_active: 1 }, { enabled: canManage });
  const [editing, setEditing] = useState(null);
  const [permsFor, setPermsFor] = useState(null);

  const columns = [
    {
      key: "name",
      header: "User",
      render: (r) => (
        <div>
          <div className="font-medium text-slate-900">{r.name}</div>
          <div className="text-xs text-slate-500">{r.email}</div>
        </div>
      ),
    },
    { key: "mobile", header: "Mobile" },
    { key: "role_name", header: "Role", render: (r) => <Badge color={ROLE_COLOR[r.role_code] ?? "gray"}>{r.role_name}</Badge> },
    { key: "department_name", header: "Department" },
    {
      key: "last_login_at",
      header: "Last login",
      render: (r) => <span className="text-xs text-slate-500">{fmtDateTime(r.last_login_at)}</span>,
    },
    { key: "is_active", header: "Status", render: (r) => <ActiveBadge active={r.is_active} /> },
    {
      key: "_actions",
      header: "",
      className: "text-right whitespace-nowrap",
      render: (r) => {
        const touchable = me.isSuperAdmin || !PRIVILEGED.includes(r.role_code);
        return (
          <div className="flex justify-end gap-1">
            {can("roles.manage") && r.role_code !== "super_admin" && touchable && (
              <Button size="icon" variant="ghost" onClick={() => setPermsFor(r)} title="Permissions" aria-label="Permissions">
                <KeySquare className="h-4 w-4" />
              </Button>
            )}
            {canManage && touchable && (
              <Button size="icon" variant="ghost" onClick={() => setEditing(r)} title="Edit" aria-label="Edit">
                <Pencil className="h-4 w-4" />
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="Users & Staff"
        description="Everyone who logs in: admins, designers, in-house and outsource staff, delivery boys."
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => setEditing({})} disabled={!roles.data}>
              Add user
            </Button>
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
            placeholder="Search name, email, mobile…"
            className="w-full sm:w-72"
          />
          <select
            className="input w-auto"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            aria-label="Role filter"
          >
            <option value="">All roles</option>
            {roles.data?.map((r) => (
              <option key={r.id} value={r.code}>
                {r.name}
              </option>
            ))}
          </select>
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
            <option value="1">Active</option>
            <option value="0">Inactive</option>
          </select>
        </div>
        <ErrorAlert message={list.error} />
        <DataTable columns={columns} rows={list.data} loading={list.loading} />
        <Pagination meta={list.meta} onPage={setPage} />
      </Card>
      {editing && (
        <UserForm
          user={editing}
          roles={roles.data ?? []}
          departments={departments.data ?? []}
          onClose={() => setEditing(null)}
          onSaved={list.reload}
        />
      )}
      {permsFor && <UserPermissionsModal user={permsFor} onClose={() => setPermsFor(null)} />}
    </>
  );
}

export default function UsersPage() {
  return (
    <RequirePermission perms={["users.view", "users.manage"]}>
      <UsersInner />
    </RequirePermission>
  );
}
