import { CheckCheck, Trash2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useMyNotifications } from '../hooks/useMyNotifications';
import { notificationsApi } from '../services';
import { prettyDateTime } from '../utils/date';
import { Button, Card, EmptyState, LoadingState, PageHeader } from '../components/ui/ui';

export default function NotificationsPage() {
  const toast = useToast();
  const { notifications, unread, loading } = useMyNotifications();

  const markAll = async () => {
    await Promise.all(notifications.filter((n) => !n.read).map((n) => notificationsApi.update(n.id, { read: true })));
    toast.success('All notifications marked as read');
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={`${unread} unread`}
        actions={<Button variant="outline" icon={CheckCheck} disabled={unread === 0} onClick={markAll}>Mark all as read</Button>}
      />
      <Card>
        {loading ? <LoadingState /> : notifications.length === 0 ? (
          <EmptyState title="No notifications" hint="Updates about your requests will appear here." />
        ) : (
          <ul className="divide-y divide-line">
            {notifications.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <button className="flex-1 text-left" onClick={() => !n.read && notificationsApi.update(n.id, { read: true })}>
                  <p className={`text-sm ${n.read ? 'text-ink' : 'font-semibold text-navy'}`}>
                    {!n.read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-teal" />}{n.title}
                  </p>
                  <p className="text-sm text-slate-500">{n.message}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{prettyDateTime(n.createdAt)}</p>
                </button>
                <Button size="sm" variant="ghost" icon={Trash2} aria-label="Delete notification" onClick={async () => { await notificationsApi.remove(n.id); toast.success('Notification removed'); }} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
