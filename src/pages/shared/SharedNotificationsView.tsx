import { useEffect, useState, type ReactNode } from 'react';
import { Bell, CheckCheck, BellRing } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import {
  markAllNotificationsRead,
  markNotificationRead,
  registerBrowserPushNotifications,
  subscribeToNotifications,
} from '@/services/notificationService';
import { extractErrorMessage, formatRelativeTime } from '@/lib/utils';
import type { AppNotification } from '@/types';

export function SharedNotificationsView({ shell: Shell }: { shell: ({ children }: { children: ReactNode }) => JSX.Element }) {
  const { profile } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    if (!profile?.uid) return;
    const unsub = subscribeToNotifications(profile.uid, (list) => {
      setItems(list);
      setLoading(false);
    });
    return () => unsub();
  }, [profile?.uid]);

  const unreadCount = items.filter((i) => !i.read).length;

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleMarkAll = async () => {
    if (!profile?.uid) return;
    try {
      await markAllNotificationsRead(profile.uid);
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleEnablePush = async () => {
    if (!profile?.uid) return;
    setPushBusy(true);
    try {
      const res = await registerBrowserPushNotifications(profile.uid);
      if (res.ok) toast.success(res.message);
      else toast.info(res.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setPushBusy(false);
    }
  };

  return (
    <Shell>
      <PageHeader
        title="Notifications"
        description="Real-time alerts for complaint submissions, assignments, status changes, escalations, and resolutions."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleEnablePush} disabled={pushBusy}>
              <BellRing className="h-4 w-4" />
              Enable Push Alerts
            </Button>
            {unreadCount > 0 && (
              <Button size="sm" onClick={handleMarkAll}>
                <CheckCheck className="h-4 w-4" />
                Mark All Read ({unreadCount})
              </Button>
            )}
          </>
        }
      />

      {loading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Loading notifications…</p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No notifications yet"
          description="You will see live updates here whenever a complaint is submitted, assigned, updated, escalated, or resolved."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card key={n.id} className={n.read ? 'bg-white' : 'border-navy-300 bg-navy-50/40'}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-navy-900">{n.title}</p>
                    {!n.read && <Badge variant="saffron">Unread</Badge>}
                    {n.complaintId && (
                      <span className="font-mono text-[11px] font-medium text-navy-600">
                        {n.complaintId}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700">{n.message}</p>
                  <p className="text-xs text-muted-foreground">{formatRelativeTime(n.createdAt)}</p>
                </div>
                {!n.read && (
                  <Button variant="outline" size="sm" className="shrink-0" onClick={() => handleMarkRead(n.id)}>
                    Mark Read
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </Shell>
  );
}
