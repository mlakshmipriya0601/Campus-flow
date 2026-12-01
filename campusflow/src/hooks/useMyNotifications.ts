import { useMemo } from 'react';
import { useCollection } from './useCollection';
import { useUser } from '../context/AuthContext';
import { notificationsApi } from '../services';

export function useMyNotifications() {
  const user = useUser();
  const { items, loading } = useCollection(notificationsApi);
  const mine = useMemo(
    () =>
      items
        .filter((n) => n.userId === user.id || (n.role && n.role === user.role))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [items, user],
  );
  return { notifications: mine, unread: mine.filter((n) => !n.read).length, loading };
}
