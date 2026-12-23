export default function Logo({ className = "", light = false }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* four overlapping ink drops in a row: yellow, blue, green, red */}
      <div className="flex h-8 shrink-0 items-center" aria-hidden="true">
        <span className="h-4 w-4 rounded-full bg-gold-400 ring-2 ring-white/20" />
        <span className="-ml-1.5 h-4 w-4 rounded-full bg-brand-500 ring-2 ring-white/20" />
        <span className="-ml-1.5 h-4 w-4 rounded-full bg-emerald-500 ring-2 ring-white/20" />
        <span className="-ml-1.5 h-4 w-4 rounded-full bg-red-500 ring-2 ring-white/20" />
      </div>
      <div className="leading-tight">
        <p className={`text-base font-bold tracking-[0.18em] ${light ? "text-white" : "text-brand-950"}`}>CHHAPAI</p>
        <p className={`text-[10px] font-medium tracking-wide uppercase ${light ? "text-gold-300/90" : "text-slate-500"}`}>
          Print House Workflow
        </p>
      </div>
    </div>
  );
}
