"use client";

import { useEffect, useState } from "react";
import { Plus, ShieldCheck, Lock } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth, RequirePermission } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import { Button, Card, PageHeader, PageLoader, Badge, Modal, Input, ErrorAlert, cx } from "@/components/ui";
import PermissionChecklist from "@/components/PermissionChecklist";

function RolesInner() {
  const { user, can } = useAuth();
  const { toast } = useFeedback();
  const [roles, setRoles] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [newRole, setNewRole] = useState({ name: "", code: "", description: "" });
  const [newErrors, setNewErrors] = useState({});

  function load(selectId) {
    return Promise.all([api.get("/roles"), api.get("/roles/permissions")])
      .then(([r, p]) => {
        setRoles(r.data);
        setPermissions(p.data);
        const pick = r.data.find((x) => x.id === selectId) ?? r.data.find((x) => x.code !== "super_admin") ?? r.data[0];
        if (pick) {
          setActiveId(pick.id);
          setSelected(new Set(pick.permissions));
        }
      })
      .catch((err) => setError(err.message));
  }
  useEffect(() => {
    load();
  }, []);

  if (!roles) return error ? <ErrorAlert message={error} /> : <PageLoader />;
  const active = roles.find((r) => r.id === activeId);
  const isSuper = active?.code === "super_admin";
  const locked = isSuper || (!user.isSuperAdmin && (active?.code === "admin" || active?.id === user.role.id));

  const select = (role) => {
    setActiveId(role.id);
    setSelected(new Set(role.permissions));
    setError("");
  };
  const toggle = (code) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(code) ? n.delete(code) : n.add(code);
      return n;
    });

  async function save() {
    setSaving(true);
    setError("");
    try {
      await api.put(`/roles/${active.id}/permissions`, { permissions: [...selected] });
      toast(`Permissions saved for ${active.name}`);
      await load(active.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function createRole(e) {
    e.preventDefault();
    setNewErrors({});
    try {
      const res = await api.post("/roles", newRole);
      toast("Role created");
      setCreating(false);
      setNewRole({ name: "", code: "", description: "" });
      await load(res.data.id);
    } catch (err) {
      setNewErrors({ ...err.errors, _: err.message });
    }
  }

  return (
    <>
      <PageHeader
        title="Roles & Permissions"
        description="Choose what each role can see and do. Individual users can also get extra permissions from the Users page."
        actions={
          can("roles.manage") && (
            <Button icon={Plus} variant="secondary" onClick={() => setCreating(true)}>
              New role
            </Button>
          )
        }
      />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card bodyClassName="p-2">
          <ul className="space-y-0.5">
            {roles.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => select(r)}
                  className={cx(
                    "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm",
                    r.id === activeId ? "bg-brand-50 font-medium text-brand-800" : "text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className={cx("h-4 w-4", r.id === activeId ? "text-brand-600" : "text-slate-400")} />
                    {r.name}
                  </span>
                  <span className="text-xs text-slate-400">
                    {r.user_count} user{r.user_count === 1 ? "" : "s"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        {active && (
          <Card
            title={active.name}
            description={active.description}
            actions={
              !locked && (
                <Button onClick={save} loading={saving}>
                  Save permissions
                </Button>
              )
            }
          >
            <ErrorAlert message={error} />
            {isSuper ? (
              <div className="flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-6 text-sm text-slate-600">
                <Lock className="h-5 w-5 text-slate-400" /> Super Admin always has every permission. This cannot be changed.
              </div>
            ) : (
              <>
                {locked && (
                  <p className="mb-4 flex items-center gap-2 text-sm text-amber-700">
                    <Lock className="h-4 w-4" /> Only Super Admin can change this role.
                  </p>
                )}
                <div className="mb-4 flex items-center gap-2 text-sm text-slate-500">
                  <Badge color="blue">{selected.size}</Badge> of {permissions.length} permissions enabled
                </div>
                <PermissionChecklist
                  permissions={permissions}
                  checked={(c) => selected.has(c)}
                  onToggle={toggle}
                  disabled={(c) => locked || (!user.isSuperAdmin && !user.permissions.includes(c))}
                />
              </>
            )}
          </Card>
        )}
      </div>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="New role"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button type="submit" form="role-form">
              Create
            </Button>
          </>
        }
      >
        <form id="role-form" onSubmit={createRole} className="space-y-4">
          <ErrorAlert message={newErrors._} />
          <Input
            label="Role name"
            required
            value={newRole.name}
            error={newErrors.name}
            onChange={(e) =>
              setNewRole({
                ...newRole,
                name: e.target.value,
                code: e.target.value
                  .toLowerCase()
                  .trim()
                  .replace(/[^a-z0-9]+/g, "_")
                  .replace(/^_|_$/g, ""),
              })
            }
          />
          <Input
            label="Code"
            required
            value={newRole.code}
            error={newErrors.code}
            hint="Lowercase letters, numbers and _"
            onChange={(e) => setNewRole({ ...newRole, code: e.target.value })}
          />
          <Input
            label="Description"
            value={newRole.description}
            onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
          />
        </form>
      </Modal>
    </>
  );
}

export default function RolesPage() {
  return (
    <RequirePermission perms={["roles.manage"]}>
      <RolesInner />
    </RequirePermission>
  );
}
