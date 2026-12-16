import React, {useCallback, useEffect, useRef, useState} from 'react';
import {FlatList, Pressable, RefreshControl, Text, View} from 'react-native';
import {COLORS} from '../../theme';
import {
  AppNotification,
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/hosting.api';
import {
  Button,
  Card,
  confirm,
  EmptyState,
  ErrorBanner,
  formatAgo,
  Loading,
  Pill,
  ScreenHeader,
  styles,
} from './ui';

/* ============================================================
   NotificationsScreen

   Deployment results, outages, recoveries, failovers and backups.
   Tap to mark as read and open the server. Long press to delete.
   ============================================================ */

type Props = {
  onBack: () => void;
  onOpenServer: (serverId: string) => void;
  onUnreadChange?: (count: number) => void;
};

const NotificationsScreen = ({onBack, onOpenServer, onUnreadChange}: Props) => {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  const updateUnread = useCallback(
    (count: number) => {
      setUnread(count);
      onUnreadChange?.(count);
    },
    [onUnreadChange],
  );

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'refresh') {
        setRefreshing(true);
      }
      try {
        const result = await listNotifications();
        if (!alive.current) {
          return;
        }
        setItems(result.notifications);
        setCursor(result.nextCursor);
        updateUnread(result.unread);
        setError(null);
      } catch (err: any) {
        if (alive.current) {
          setError(err?.message || 'Notifications could not be loaded.');
        }
      } finally {
        if (alive.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [updateUnread],
  );

  useEffect(() => {
    alive.current = true;
    load('initial');
    return () => {
      alive.current = false;
    };
  }, [load]);

  const loadMore = async () => {
    if (!cursor || loadingMore) {
      return;
    }
    setLoadingMore(true);
    try {
      const result = await listNotifications({before: cursor});
      if (alive.current) {
        setItems(current => [...current, ...result.notifications]);
        setCursor(result.nextCursor);
      }
    } catch {
      // The next scroll tries again.
    } finally {
      if (alive.current) {
        setLoadingMore(false);
      }
    }
  };

  const open = async (item: AppNotification) => {
    if (!item.read) {
      // Update the screen first. The server call follows.
      setItems(current => current.map(entry => (entry.id === item.id ? {...entry, read: true} : entry)));
      updateUnread(Math.max(0, unread - 1));
      markNotificationRead(item.id).catch(() => {});
    }
    if (item.serverId) {
      onOpenServer(item.serverId);
    }
  };

  const remove = (item: AppNotification) =>
    confirm('Delete this notification?', item.title, 'Delete', async () => {
      try {
        await deleteNotification(item.id);
        setItems(current => current.filter(entry => entry.id !== item.id));
        if (!item.read) {
          updateUnread(Math.max(0, unread - 1));
        }
      } catch (err: any) {
        setError(err?.message || 'The notification could not be deleted.');
      }
    }, true);

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems(current => current.map(entry => ({...entry, read: true})));
      updateUnread(0);
    } catch (err: any) {
      setError(err?.message || 'Could not mark notifications as read.');
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : undefined}
        onBack={onBack}
        right={unread > 0 ? <Button title="Read all" kind="secondary" compact onPress={markAll} /> : undefined}
      />

      {loading ? (
        <Loading text="Loading notifications" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.content}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load('refresh')} tintColor={COLORS.teal} />
          }
          ListHeaderComponent={error ? <ErrorBanner message={error} onRetry={() => load('refresh')} /> : null}
          ListEmptyComponent={
            error ? null : (
              <EmptyState
                title="Nothing yet"
                message="Deployments, outages, recoveries and failovers are reported here."
              />
            )
          }
          renderItem={({item}) => (
            <Pressable
              onPress={() => open(item)}
              onLongPress={() => remove(item)}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}. ${item.message}`}
              style={({pressed}) => pressed && styles.pressed}>
              <Card style={item.read ? undefined : {borderColor: COLORS.teal, borderWidth: 1.5}}>
                <View style={styles.between}>
                  <Pill status={item.severity} />
                  <Text style={styles.caption}>{formatAgo(item.createdAt)}</Text>
                </View>
                <Text style={[styles.title, {marginTop: 8}]}>{item.title}</Text>
                <Text style={styles.caption}>{item.message}</Text>
              </Card>
            </Pressable>
          )}
        />
      )}
    </View>
  );
};

export default NotificationsScreen;
