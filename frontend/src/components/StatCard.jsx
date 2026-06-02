const StatCard = ({ label, value, accent }) => {
  return (
    <div className="overflow-hidden rounded-3xl border border-white/60 bg-white/85 p-6 shadow-panel backdrop-blur">
      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
      <div className="mt-4 flex items-end justify-between gap-4">
        <p className="min-w-0 flex-1 overflow-hidden text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl break-words">
          <span className="block truncate">{value}</span>
        </p>
        <div className={`h-12 w-12 shrink-0 rounded-2xl ${accent}`} />
      </div>
    </div>
  );
};

export default StatCard;
