const Loader = ({ visible }) => {
  if (!visible) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 backdrop-blur-sm">
      <div className="rounded-3xl bg-white px-6 py-5 shadow-panel">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-950" />
          <p className="text-sm font-semibold text-slate-800">Loading...</p>
        </div>
      </div>
    </div>
  );
};

export default Loader;
