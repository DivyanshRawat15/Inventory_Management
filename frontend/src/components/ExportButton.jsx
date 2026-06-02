const ExportButton = ({ onClick, label }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
    >
      {label || "Export CSV"}
    </button>
  );
};

export default ExportButton;
