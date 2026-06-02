import { useDeferredValue, useEffect, useState } from "react";
import DataTable from "../components/DataTable";
import PaginationControls from "../components/PaginationControls";
import PageCard from "../components/PageCard";
import dashboardService from "../services/dashboardService";
import { formatDateTime } from "../utils/formatters";

const AuditLogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    const loadLogs = async () => {
      const data = await dashboardService.getAuditLogs({
        page,
        limit: 10,
        search: deferredSearch,
      });

      setLogs(data.items);
      setPagination(data.pagination);
    };

    loadLogs();
  }, [page, deferredSearch]);

  useEffect(() => {
    setPage(1);
  }, [deferredSearch]);

  return (
    <PageCard title="Audit Logs">
      <div className="mb-5">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 lg:max-w-sm"
          placeholder="Search by user, action, entity, or details"
        />
      </div>

      <DataTable
        columns={[
          {
            key: "user_name",
            label: "User",
            render: (_value, row) => row.user_name || row.user_email || "System",
          },
          { key: "action", label: "Action" },
          { key: "entity", label: "Entity" },
          { key: "details", label: "Details" },
          { key: "created_at", label: "Timestamp", render: (value) => formatDateTime(value) },
        ]}
        rows={logs}
      />
      <PaginationControls pagination={pagination} onPageChange={setPage} />
    </PageCard>
  );
};

export default AuditLogsPage;
