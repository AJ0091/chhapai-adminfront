"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useFeedback } from "@/components/ui/feedback";
import { Button, Card, PageHeader, Input, ErrorAlert } from "@/components/ui";

export default function ProfilePage() {
  const { user } = useAuth();
  const { toast } = useFeedback();
  const [v, setV] = useState({ current_password: "", new_password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setError("");
    if (v.new_password !== v.confirm) return setErrors({ confirm: "Passwords do not match" });
    setSaving(true);
    try {
      await api.post("/auth/change-password", { current_password: v.current_password, new_password: v.new_password });
      toast("Password changed. Other sessions have been logged out.");
      setV({ current_password: "", new_password: "", confirm: "" });
    } catch (err) {
      setErrors(err.errors);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="My account" description={`${user.email} · ${user.role.name}`} />
      <Card title="Change password" className="max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          <ErrorAlert message={error} />
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            required
            value={v.current_password}
            error={errors.current_password}
            onChange={set("current_password")}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            value={v.new_password}
            error={errors.new_password}
            hint="At least 8 characters"
            onChange={set("new_password")}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            required
            value={v.confirm}
            error={errors.confirm}
            onChange={set("confirm")}
          />
          <Button type="submit" loading={saving}>
            Update password
          </Button>
        </form>
      </Card>
    </>
  );
}
