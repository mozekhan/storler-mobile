import React, { useState, useEffect, useCallback } from 'react';
import StorlerLoader from '../../../components/ui/StorlerLoader';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  ScrollView,
  StyleSheet,
} from 'react-native';
import {
  Search,
  ChevronRight,
  AlertCircle,
  Filter,
  X,
  ShieldAlert,
  Activity,
  AlertTriangle,
} from 'lucide-react-native';
import AdminService from '../../../services/adminService';
import { formatDateTime } from '../../../utils/formatters';
import {
  colors,
  spacing,
  typography,
  radius,
  shadows,
} from '../../../constants/tokens';
import Screen from '../../../components/ui/Screen';
import ScreenHeader from '../../../components/ui/ScreenHeader';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import PaginationBar from '../../../components/ui/PaginationBar';

const ACTION_VERBS = {
  CREATE: 'created',
  UPDATE: 'updated',
  DELETE: 'deleted',
  LOGIN: 'signed in',
  LOGOUT: 'signed out',
  PRINT: 'printed',
  SCAN: 'scanned',
  APPROVE: 'approved',
  REJECT: 'rejected',
  RELEASE: 'released',
  PAYMENT: 'processed payment for',
  REFUND: 'refunded',
};

const ACTION_ICONS = {
  CREATE: '📝',
  UPDATE: '✏️',
  DELETE: '🗑️',
  LOGIN: '🔑',
  LOGOUT: '🚪',
  PRINT: '🖨️',
  SCAN: '📷',
  APPROVE: '✅',
  REJECT: '❌',
  RELEASE: '📦',
  PAYMENT: '💳',
  REFUND: '↩️',
};

const SEVERITY_STYLES = {
  INFO: { bg: '#E0F2FE', fg: '#0369A1', label: 'Info' },
  WARNING: { bg: '#FEF3C7', fg: '#B45309', label: 'Warning' },
  CRITICAL: { bg: '#FEE2E2', fg: '#B91C1C', label: 'Critical' },
};

const humanizeKey = (key) =>
  String(key || '')
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (c) => c.toUpperCase());

const humanizeValue = (val) => {
  if (val === null || val === undefined || val === '') return 'None';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') return val.toLocaleString();
  if (typeof val === 'string') {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) {
      return formatDateTime(val);
    }
    return val;
  }
  if (Array.isArray(val)) {
    return val.length === 0 ? 'None' : val.map(humanizeValue).join(', ');
  }
  if (typeof val === 'object') {
    return (
      Object.entries(val)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${humanizeKey(k)}: ${humanizeValue(v)}`)
        .join(' • ') || 'None'
    );
  }
  return String(val);
};

const humanizeRole = (role) =>
  String(role || 'Staff')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const humanizeSummary = (item) => {
  const actor =
    [item.actorId?.firstName, item.actorId?.lastName].filter(Boolean).join(' ') ||
    item.actorId?.email ||
    'A team member';
  const verb = ACTION_VERBS[item.action] || String(item.action || 'acted on').toLowerCase();
  const resource = humanizeKey(item.resourceType || 'record');
  if (item.action === 'LOGIN' || item.action === 'LOGOUT') {
    return `${actor} ${verb}`;
  }
  const subAction = item.details?.metadata?.action
    ? ` (${humanizeKey(item.details.metadata.action)})`
    : '';
  return `${actor} ${verb} ${resource}${subAction}`;
};

export default function AuditLogs() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [logs, setLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [filterModal, setFilterModal] = useState(false);
  const [filters, setFilters] = useState({
    action: '',
    resourceType: '',
    severity: '',
    startDate: '',
    endDate: '',
  });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    pages: 1,
  });

  const hasActiveFilters = Object.values(filters).some((v) => Boolean(String(v || '').trim()));

  const fetchLogs = useCallback(
    async (targetPage = page) => {
      try {
        const params = {
          page: targetPage,
          limit: 25,
          search: searchTerm.trim() || undefined,
          ...filters,
        };
        Object.keys(params).forEach((key) => {
          if (!params[key]) delete params[key];
        });

        const result = await AdminService.getActivityLogs(params);
        setLogs(result?.logs || []);
        const pg = result?.pagination || {};
        setPagination({
          page: pg.page || targetPage,
          limit: pg.limit || 25,
          total: pg.total || 0,
          pages: Math.max(1, pg.pages || 1),
        });
      } catch (error) {
        Alert.alert('Error', error?.response?.data?.message || 'Failed to load audit logs');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, searchTerm, filters],
  );

  useEffect(() => {
    setPage(1);
  }, [searchTerm, filters]);

  useEffect(() => {
    const t = setTimeout(() => fetchLogs(page), 200);
    return () => clearTimeout(t);
  }, [page, fetchLogs]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchLogs(1);
    setPage(1);
  };

  const applyFilters = () => {
    setFilterModal(false);
    setPage(1);
    fetchLogs(1);
  };

  const clearFilters = () => {
    setFilters({
      action: '',
      resourceType: '',
      severity: '',
      startDate: '',
      endDate: '',
    });
    setFilterModal(false);
    setPage(1);
  };

  const renderHumanObjectRows = (obj) => {
    if (!obj || typeof obj !== 'object') return null;
    const entries = Object.entries(obj).filter(
      ([k, v]) =>
        v !== undefined &&
        v !== null &&
        v !== '' &&
        !['_id', '__v', 'password', 'refreshToken'].includes(k),
    );
    if (entries.length === 0) return null;
    return entries.map(([k, v], idx) => (
      <View
        key={k}
        style={[
          styles.detailRow,
          idx === entries.length - 1 && { borderBottomWidth: 0 },
        ]}
      >
        <Text style={styles.detailLabel}>{humanizeKey(k)}</Text>
        <Text style={styles.detailValue}>{humanizeValue(v)}</Text>
      </View>
    ));
  };

  const renderLog = ({ item }) => {
    const sev = SEVERITY_STYLES[item.severity] || SEVERITY_STYLES.INFO;
    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => setSelectedLog(item)}
      >
        <Card style={[styles.logCard, shadows.sm]}>
          <View style={styles.logRow}>
            <View style={styles.iconCircle}>
              <Text style={styles.iconEmoji}>{ACTION_ICONS[item.action] || '📌'}</Text>
            </View>
            <View style={styles.logBody}>
              <View style={styles.logTopLine}>
                <Text style={styles.logSummary} numberOfLines={2}>
                  {humanizeSummary(item)}
                </Text>
                <View style={[styles.sevPill, { backgroundColor: sev.bg }]}>
                  <Text style={[styles.sevText, { color: sev.fg }]}>{sev.label}</Text>
                </View>
              </View>
              <Text style={styles.logMeta} numberOfLines={1}>
                {humanizeRole(item.actorRole)}
                {item.storeId?.name ? ` · ${item.storeId.name}` : ''} · {formatDateTime(item.timestamp || item.createdAt)}
              </Text>
              {item.details?.metadata?.reason ? (
                <Text style={styles.logReason} numberOfLines={2}>
                  Reason: {item.details.metadata.reason}
                </Text>
              ) : null}
            </View>
            <ChevronRight size={16} color={colors.gray[400]} style={{ marginLeft: 4 }} />
          </View>
        </Card>
      </TouchableOpacity>
    );
  };

  const criticalCount = logs.filter((l) => l.severity === 'CRITICAL').length;
  const warningCount = logs.filter((l) => l.severity === 'WARNING').length;

  return (
    <Screen
      scroll={false}
      padded={false}
      header={
        <ScreenHeader
          title="Audit Logs"
          showBack
          rightAction={
            <TouchableOpacity
              onPress={() => setFilterModal(true)}
              style={[
                styles.headerFilterBtn,
                hasActiveFilters && styles.headerFilterBtnActive,
              ]}
            >
              <Filter size={18} color={hasActiveFilters ? colors.white : colors.gray[700]} />
            </TouchableOpacity>
          }
        />
      }
    >
      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <Search size={18} color={colors.gray[400]} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search activity, resource, or reason…"
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholderTextColor={colors.gray[400]}
        />
        {searchTerm.length > 0 && (
          <TouchableOpacity onPress={() => setSearchTerm('')}>
            <X size={18} color={colors.gray[400]} />
          </TouchableOpacity>
        )}
      </View>

      {/* Stats Strip */}
      <View style={styles.statsRow}>
        <View style={[styles.statBox, { backgroundColor: colors.primarySoft }]}>
          <Activity size={15} color={colors.primary} />
          <Text style={[styles.statVal, { color: colors.primary }]}>
            {pagination.total || 0}
          </Text>
          <Text style={styles.statLbl}>Total</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.warningSoft }]}>
          <AlertTriangle size={15} color={colors.warningDark} />
          <Text style={[styles.statVal, { color: colors.warningDark }]}>
            {warningCount}
          </Text>
          <Text style={styles.statLbl}>Warnings</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.errorSoft }]}>
          <ShieldAlert size={15} color={colors.error} />
          <Text style={[styles.statVal, { color: colors.error }]}>
            {criticalCount}
          </Text>
          <Text style={styles.statLbl}>Critical</Text>
        </View>
      </View>

      {loading && !refreshing && logs.length === 0 ? (
        <View style={styles.center}>
          <StorlerLoader />
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item._id}
          renderItem={renderLog}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <AlertCircle size={42} color={colors.gray[300]} />
              <Text style={styles.emptyTitle}>No audit logs found</Text>
              <Text style={styles.emptySub}>
                {hasActiveFilters || searchTerm
                  ? 'Try adjusting your search or filters'
                  : 'Business activity will appear here automatically'}
              </Text>
            </View>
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
        />
      )}

      {/* Humanized Log Detail Modal */}
      <Modal
        visible={Boolean(selectedLog)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedLog(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Activity Details</Text>
              <TouchableOpacity onPress={() => setSelectedLog(null)}>
                <X size={22} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>

            {selectedLog && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.summaryBanner}>
                  <Text style={styles.summaryBannerTitle}>
                    {humanizeSummary(selectedLog)}
                  </Text>
                  <Text style={styles.summaryBannerTime}>
                    {formatDateTime(selectedLog.timestamp || selectedLog.createdAt)}
                  </Text>
                </View>

                <View style={styles.detailCard}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Performed By</Text>
                    <Text style={styles.detailValue}>
                      {[selectedLog.actorId?.firstName, selectedLog.actorId?.lastName]
                        .filter(Boolean)
                        .join(' ') ||
                        selectedLog.actorId?.email ||
                        'System'}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Role</Text>
                    <Text style={styles.detailValue}>
                      {humanizeRole(selectedLog.actorRole)}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Area / Resource</Text>
                    <Text style={styles.detailValue}>
                      {humanizeKey(selectedLog.resourceType)}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Severity</Text>
                    <Text style={styles.detailValue}>
                      {selectedLog.severity || 'INFO'}
                    </Text>
                  </View>
                  <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                    <Text style={styles.detailLabel}>Store</Text>
                    <Text style={styles.detailValue}>
                      {selectedLog.storeId?.name || 'All / Business-wide'}
                    </Text>
                  </View>
                </View>

                {selectedLog.details?.before &&
                  Object.keys(selectedLog.details.before).length > 0 && (
                    <View style={styles.detailSection}>
                      <Text style={styles.detailSectionTitle}>Previous Values</Text>
                      <View style={styles.detailCard}>
                        {renderHumanObjectRows(selectedLog.details.before)}
                      </View>
                    </View>
                  )}

                {selectedLog.details?.after &&
                  Object.keys(selectedLog.details.after).length > 0 && (
                    <View style={styles.detailSection}>
                      <Text style={styles.detailSectionTitle}>Updated Values</Text>
                      <View style={styles.detailCard}>
                        {renderHumanObjectRows(selectedLog.details.after)}
                      </View>
                    </View>
                  )}

                {selectedLog.details?.metadata &&
                  Object.keys(selectedLog.details.metadata).length > 0 && (
                    <View style={styles.detailSection}>
                      <Text style={styles.detailSectionTitle}>Additional Context</Text>
                      <View style={styles.detailCard}>
                        {renderHumanObjectRows(selectedLog.details.metadata)}
                      </View>
                    </View>
                  )}

                <Button
                  variant="secondary"
                  fullWidth
                  onPress={() => setSelectedLog(null)}
                  style={{ marginTop: spacing[4], marginBottom: spacing[2] }}
                >
                  Close
                </Button>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Filter Modal */}
      <Modal
        visible={filterModal}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Audit Logs</Text>
              <TouchableOpacity onPress={() => setFilterModal(false)}>
                <X size={22} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.filterLabel}>Severity</Text>
              <View style={styles.chipRow}>
                {['INFO', 'WARNING', 'CRITICAL'].map((sev) => {
                  const active = filters.severity === sev;
                  return (
                    <TouchableOpacity
                      key={sev}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() =>
                        setFilters((f) => ({ ...f, severity: active ? '' : sev }))
                      }
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {sev}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.filterLabel}>Action</Text>
              <View style={styles.chipRow}>
                {['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'APPROVE'].map((act) => {
                  const active = filters.action === act;
                  return (
                    <TouchableOpacity
                      key={act}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() =>
                        setFilters((f) => ({ ...f, action: active ? '' : act }))
                      }
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {act}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.filterLabel}>Resource Type</Text>
              <TextInput
                style={styles.filterInput}
                placeholder="e.g. Transaction, Product, Inventory, User"
                value={filters.resourceType}
                onChangeText={(text) =>
                  setFilters((f) => ({ ...f, resourceType: text }))
                }
                placeholderTextColor={colors.gray[400]}
              />

              <View style={styles.dateRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.filterLabel}>Start Date</Text>
                  <TextInput
                    style={styles.filterInput}
                    placeholder="YYYY-MM-DD"
                    value={filters.startDate}
                    onChangeText={(text) =>
                      setFilters((f) => ({ ...f, startDate: text }))
                    }
                    placeholderTextColor={colors.gray[400]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.filterLabel}>End Date</Text>
                  <TextInput
                    style={styles.filterInput}
                    placeholder="YYYY-MM-DD"
                    value={filters.endDate}
                    onChangeText={(text) =>
                      setFilters((f) => ({ ...f, endDate: text }))
                    }
                    placeholderTextColor={colors.gray[400]}
                  />
                </View>
              </View>

              <View style={styles.filterFooter}>
                <Button variant="secondary" style={{ flex: 1 }} onPress={clearFilters}>
                  Clear All
                </Button>
                <Button variant="primary" style={{ flex: 1 }} onPress={applyFilters}>
                  Apply Filters
                </Button>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerFilterBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerFilterBtnActive: {
    backgroundColor: colors.primary,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    marginHorizontal: spacing[4],
    marginTop: spacing[3],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    fontSize: typography.size.sm,
    color: colors.gray[900],
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    marginBottom: spacing[3],
  },
  statBox: {
    flex: 1,
    borderRadius: radius.lg,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    alignItems: 'center',
  },
  statVal: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    marginTop: 2,
  },
  statLbl: {
    fontSize: 11,
    color: colors.gray[600],
    marginTop: 1,
  },
  listContent: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[8],
    gap: spacing[2] + 2,
  },
  logCard: {
    padding: spacing[3] + 2,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconEmoji: { fontSize: 17 },
  logBody: {
    flex: 1,
    minWidth: 0,
  },
  logTopLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  logSummary: {
    flex: 1,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    lineHeight: 19,
  },
  sevPill: {
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.full,
    flexShrink: 0,
  },
  sevText: {
    fontSize: 10,
    fontWeight: typography.weight.bold,
  },
  logMeta: {
    fontSize: 11,
    color: colors.gray[500],
    marginTop: 4,
  },
  logReason: {
    fontSize: 11,
    color: colors.primary,
    marginTop: 3,
    fontWeight: typography.weight.medium,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: spacing[10],
  },
  emptyTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    marginTop: spacing[3],
  },
  emptySub: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: spacing[1],
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing[5],
    maxHeight: '86%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[4],
  },
  modalTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  summaryBanner: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing[3] + 2,
    marginBottom: spacing[4],
  },
  summaryBannerTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  summaryBannerTime: {
    fontSize: 11,
    color: colors.gray[600],
    marginTop: 4,
  },
  detailSection: {
    marginTop: spacing[4],
  },
  detailSectionTitle: {
    fontSize: 11,
    fontWeight: typography.weight.bold,
    color: colors.gray[500],
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing[2],
  },
  detailCard: {
    backgroundColor: colors.gray[50],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing[3],
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing[3],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    fontWeight: typography.weight.medium,
  },
  detailValue: {
    flex: 1,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    textAlign: 'right',
  },
  filterLabel: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    marginBottom: spacing[2],
    marginTop: spacing[2],
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1] + 2,
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
  },
  chipTextActive: {
    color: colors.white,
  },
  filterInput: {
    backgroundColor: colors.gray[50],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2] + 2,
    fontSize: typography.size.sm,
    color: colors.gray[900],
    marginBottom: spacing[2],
  },
  dateRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  filterFooter: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[4],
    marginBottom: spacing[2],
  },
});
