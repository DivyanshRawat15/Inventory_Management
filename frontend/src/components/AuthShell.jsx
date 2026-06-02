const AuthShell = ({ title, subtitle, children }) => {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-panel lg:grid-cols-[1.05fr_0.95fr]">
        <div className="hidden bg-slate-950 p-10 text-white lg:block">
          <p className="text-sm uppercase tracking-[0.28em] text-sky-300">Inventory Demand</p>
          <h1 className="mt-6 max-w-sm text-5xl font-extrabold leading-tight">
            Smarter stock control for growing teams.
          </h1>
          <p className="mt-6 max-w-md text-base text-slate-300">
            Track products, monitor inventory, manage sales, and catch low-stock risks before
            they become missed revenue.
          </p>
        </div>

        <div className="p-8 sm:p-10">
          <h2 className="mt-3 text-3xl font-extrabold text-slate-900">{title}</h2>
          <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
};

export default AuthShell;
