// app/(app)/(stacks)/notifications/index.jsx
import React, { useState, useEffect, useCallback } from 'react';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {
  Bell,
  Info,
  Package,
  DollarSign,
  Check,
  CheckCheck,
  Trash2,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { formatDate } from '../../../../utils/formatDate';
import NotificationService from '../../../../services/notificationService';
import {
  colors,
  spacing,
  typography,
  radius,
  shadows,
} from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import EmptyState from '../../../../components/ui/EmptyState';
import PaginationBar from '../../../../components/ui/PaginationBar';

const TYPE_ICONS = {
  TRANSACTION: DollarSign,
  INVENTORY: Package,
  PAYMENT: DollarSign,
  SYSTEM: Info,
  REPORT: Info,
};

const PRIORITY_COLORS = {
  LOW: { bg: colors.gray[100], fg: colors.gray[600] },
  MEDIUM: { bg: colors.infoSoft, fg: colors.info },
  HIGH: { bg: colors.warningSoft, fg: colors.warningDark || colors.warning },
  URGENT: { bg: colors.errorSoft, fg: colors.error },
};

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyAction, setBusyAction] = useState(null); // 'read-all' | 'clear-all' | notificationId
  const [filter, setFilter] = useState('all');
  const [unreadCount, setUnreadCount] = useState(0);

  const load = useCallback(async () => {
    try {
      const params = { page, limit: 20, ...(filter === 'unread' ? { read: 'false' } : {}) };
      const data = await NotificationService.getNotifications(params);
      const list = Array.isArray(data?.notifications) ? data.notifications : [];
      setNotifications(list);
      const pg = data?.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
      setUnreadCount(
        typeof data?.unreadCount === 'number'
          ? data.unreadCount
          : list.filter((n) => !n.read).length,
      );
    } catch {
      // Keep previous list on transient failure
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, filter]);

  useEffect(() => {
    setPage(1);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const handleMarkAsRead = async (id) => {
    if (!id || busyAction) return;
    setBusyAction(id);
    Haptics.selectionAsync().catch(() => {});
    try {
      await NotificationService.markAsRead(id);
      setNotifications((prev) =>
        filter === 'unread'
          ? prev.filter((n) => n._id !== id)
          : prev.map((n) => (n._id === id ? { ...n, read: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to mark as read');
    } finally {
      setBusyAction(null);
    }
  };

  const handleReadAll = async () => {
    if (unreadCount <= 0 || busyAction) return;
    setBusyAction('read-all');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await NotificationService.markAllAsRead();
      setNotifications((prev) =>
        filter === 'unread' ? [] : prev.map((n) => ({ ...n, read: true })),
      );
      setUnreadCount(0);
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to mark all as read');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteOne = async (item) => {
    if (!item?._id || busyAction) return;
    setBusyAction(item._id);
    Haptics.selectionAsync().catch(() => {});
    try {
      await NotificationService.deleteNotification(item._id);
      setNotifications((prev) => prev.filter((n) => n._id !== item._id));
      if (!item.read) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to delete notification');
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearAll = () => {
    if (notifications.length === 0 || busyAction) return;
    Alert.alert(
      'Clear All Notifications',
      'This will permanently delete all your notifications. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            setBusyAction('clear-all');
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            try {
              await NotificationService.deleteAllNotifications();
              setNotifications([]);
              setUnreadCount(0);
            } catch (err) {
              Alert.alert(
                'Error',
                err?.response?.data?.message || 'Failed to clear notifications',
              );
            } finally {
              setBusyAction(null);
            }
          },
        },
      ],
    );
  };

  const renderItem = ({ item }) => {
    const Icon = TYPE_ICONS[item.type] || Bell;
    const priority = PRIORITY_COLORS[item.priority] || PRIORITY_COLORS.MEDIUM;
    const isBusy = busyAction === item._id;

    return (
      <TouchableOpacity
        style={[styles.card, !item.read && styles.cardUnread]}
        onPress={() => !item.read && handleMarkAsRead(item._id)}
        activeOpacity={0.78}
        disabled={isBusy}
      >
        <View style={styles.row}>
          <View
            style={[
              styles.iconWrap,
              !item.read && { backgroundColor: colors.primarySoft },
            ]}
          >
            <Icon size={18} color={item.read ? colors.gray[500] : colors.primary} />
          </View>

          <View style={{ flex: 1 }}>
            <View style={styles.titleRow}>
              <Text
                style={[styles.title, !item.read && styles.titleUnread]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              {!item.read && <View style={styles.unreadDot} />}
            </View>

            <Text style={styles.message} numberOfLines={3}>
              {item.message}
            </Text>

            <View style={styles.metaRow}>
              <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
              {item.priority ? (
                <View style={[styles.priorityBadge, { backgroundColor: priority.bg }]}>
                  <Text style={[styles.priorityText, { color: priority.fg }]}>
                    {item.priority}
                  </Text>
                </View>
              ) : null}

              <View style={styles.itemActions}>
                {!item.read && (
                  <TouchableOpacity
                    style={styles.markReadPill}
                    onPress={() => handleMarkAsRead(item._id)}
                    disabled={isBusy}
                  >
                    {isBusy ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <>
                        <Check size={12} color={colors.primary} />
                        <Text style={styles.markReadText}>Mark read</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDeleteOne(item)}
                  disabled={isBusy}
                  accessibilityLabel="Delete notification"
                >
                  <Trash2 size={14} color={colors.gray[400]} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Screen
      scroll={false}
      padded={false}
      header={<ScreenHeader title="Notifications" showBack />}
    >
      {/* Filter & Bulk Actions Toolbar */}
      <View style={styles.toolbar}>
        <View style={styles.filterGroup}>
          <TouchableOpacity
            style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
            onPress={() => setFilter('all')}
          >
            <Text
              style={[
                styles.filterChipText,
                filter === 'all' && styles.filterChipTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filter === 'unread' && styles.filterChipActive]}
            onPress={() => setFilter('unread')}
          >
            <Text
              style={[
                styles.filterChipText,
                filter === 'unread' && styles.filterChipTextActive,
              ]}
            >
              Unread {unreadCount > 0 ? `(${unreadCount})` : ''}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bulkGroup}>
          {unreadCount > 0 && (
            <TouchableOpacity
              style={styles.bulkBtn}
              onPress={handleReadAll}
              disabled={Boolean(busyAction)}
            >
              {busyAction === 'read-all' ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  <CheckCheck size={14} color={colors.primary} />
                  <Text style={styles.bulkBtnText}>Read all</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {notifications.length > 0 && (
            <TouchableOpacity
              style={[styles.bulkBtn, styles.clearBtn]}
              onPress={handleClearAll}
              disabled={Boolean(busyAction)}
            >
              {busyAction === 'clear-all' ? (
                <ActivityIndicator size="small" color={colors.error} />
              ) : (
                <>
                  <Trash2 size={14} color={colors.error} />
                  <Text style={styles.clearBtnText}>Clear</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading && !refreshing ? (
        <View style={styles.loaderWrap}>
          <StorlerLoader />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(n) => n._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListFooterComponent={
            <PaginationBar
              page={page}
              totalPages={pagination.pages}
              total={pagination.total}
              loading={loading}
              onPageChange={setPage}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<Bell size={40} color={colors.gray[400]} />}
              title="No notifications"
              description={
                filter === 'unread'
                  ? "You're all caught up!"
                  : 'New alerts and transaction updates will appear here.'
              }
            />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: spacing[3],
    gap: 8,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
  },
  filterChipActive: { backgroundColor: colors.primary },
  filterChipText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
  },
  filterChipTextActive: { color: colors.white },

  bulkGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bulkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  bulkBtnText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.primary,
  },
  clearBtn: {
    backgroundColor: colors.errorSoft,
  },
  clearBtnText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.error,
  },

  loaderWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    paddingHorizontal: 10,
    paddingBottom: spacing[8],
  },
  card: {
    width: '100%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[3],
    marginBottom: spacing[2],
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.gray[100],
    ...shadows.sm,
  },
  cardUnread: {
    borderLeftColor: colors.primary,
    backgroundColor: '#FAFBFF',
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  title: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[800],
    flexShrink: 1,
  },
  titleUnread: {
    color: colors.gray[900],
    fontWeight: typography.weight.bold,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  message: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    marginTop: 3,
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing[2],
  },
  date: { fontSize: typography.size.xs, color: colors.gray[400] },
  priorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.sm,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: typography.weight.semibold,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
    gap: 8,
  },
  markReadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  markReadText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
    color: colors.primary,
  },
  deleteBtn: {
    padding: 4,
  },
});
