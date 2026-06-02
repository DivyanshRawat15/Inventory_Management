import { useEffect, useMemo, useState } from "react";
import PageCard from "../components/PageCard";
import dashboardService from "../services/dashboardService";
import { formatDate } from "../utils/formatters";

const STORAGE_KEY = "notifications_read";

const readStoredIds = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_error) {
    return [];
  }
};

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState(() => readStoredIds());

  useEffect(() => {
    const load = async () => {
      const data = await dashboardService.getNotifications();
      setNotifications(data);
    };

    load();
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(readIds));
  }, [readIds]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !readIds.includes(item.id)).length,
    [notifications, readIds]
  );

  const markAsRead = (id) => {
    setReadIds((current) => (current.includes(id) ? current : [...current, id]));
  };

  const markAllAsRead = () => {
    setReadIds(notifications.map((item) => item.id));
  };

  return (
    <PageCard
      title="Notifications"
      action={
        <button
          type="button"
          onClick={markAllAsRead}
          className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white"
        >
          Mark all as read
        </button>
      }
    >
      <p className="mb-4 text-sm text-slate-500">Unread: {unreadCount}</p>

      <div className="space-y-3">
        {notifications.map((item) => {
          const isRead = readIds.includes(item.id);

          return (
            <article
              key={item.id}
              className={`rounded-3xl border p-4 ${
                isRead ? "border-slate-100 bg-slate-50" : "border-amber-200 bg-amber-50"
              }`}
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.message}</p>
                  <p className="mt-1 text-xs text-slate-500">{formatDate(item.created_at)}</p>
                </div>
                <div className="flex gap-2">
                  {!isRead ? (
                    <button
                      type="button"
                      onClick={() => markAsRead(item.id)}
                      className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                    >
                      Mark as read
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </PageCard>
  );
};

export default NotificationsPage;
