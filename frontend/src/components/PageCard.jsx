const PageCard = ({ title, children, action }) => {
  return (
    <section className="rounded-3xl border border-white/60 bg-white/85 p-6 shadow-panel backdrop-blur">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-xl font-extrabold text-slate-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
};

export default PageCard;
