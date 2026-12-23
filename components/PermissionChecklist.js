"use client";

import { useMemo } from "react";

/** Permissions grouped by module, each with a checkbox. `checked(code)` / `onToggle(code)` / `disabled(code)`. */
export default function PermissionChecklist({ permissions, checked, onToggle, disabled = () => false, renderExtra }) {
  const groups = useMemo(() => {
    const g = new Map();
    for (const p of permissions) {
      if (!g.has(p.module)) g.set(p.module, []);
      g.get(p.module).push(p);
    }
    return [...g.entries()];
  }, [permissions]);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {groups.map(([module, perms]) => (
        <fieldset key={module} className="rounded-lg border border-slate-200 p-4">
          <legend className="px-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">{module}</legend>
          <div className="space-y-2.5">
            {perms.map((p) => (
              <label key={p.code} className={`flex items-start gap-2.5 ${disabled(p.code) ? "opacity-60" : "cursor-pointer"}`}>
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600"
                  checked={checked(p.code)}
                  disabled={disabled(p.code)}
                  onChange={() => onToggle(p.code)}
                />
                <span className="flex-1">
                  <span className="block text-sm text-slate-800">{p.name}</span>
                  <span className="block font-mono text-[11px] text-slate-400">{p.code}</span>
                </span>
                {renderExtra?.(p.code)}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
