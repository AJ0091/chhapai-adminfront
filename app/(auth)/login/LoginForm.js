"use client";

import { useState } from "react";
import { LogIn } from "lucide-react";
import { api } from "@/lib/api";
import { Button, Input, ErrorAlert } from "@/components/ui";
import Logo from "@/components/Logo";

export default function LoginForm() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setErrors({});
    try {
      await api.post("/auth/login", form);
      const next = new URLSearchParams(window.location.search).get("next");
      // only allow same-site relative paths
      window.location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
    } catch (err) {
      setError(err.message);
      setErrors(err.errors);
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-800 via-brand-900 to-brand-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Logo light />
        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl leading-tight font-semibold text-white">
            Every print job, every station, <span className="text-gold-300">one clear view.</span>
          </h1>
          <p className="mt-4 text-brand-100/90">
            Track purchase requests from design to delivery. Assign stations, send work to vendors, and see what is pending at a glance.
          </p>
        </div>
        <p className="text-xs text-gold-300/70">CHHAPAI · Print House Management</p>
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute top-1/3 -right-10 h-72 w-72 rounded-full bg-red-500/20 blur-3xl" />
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />
          <h2 className="text-2xl font-semibold text-brand-950">Log in</h2>
          <p className="mt-1 mb-8 text-sm text-slate-500">Use the account given to you by your administrator.</p>
          <ErrorAlert message={error} />
          <form onSubmit={onSubmit} className="space-y-4">
            <Input
              label="Email or login id"
              type="text"
              autoComplete="username"
              required
              value={form.email}
              error={errors.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              value={form.password}
              error={errors.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <Button type="submit" className="w-full justify-center" loading={loading} icon={LogIn}>
              Log in
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
