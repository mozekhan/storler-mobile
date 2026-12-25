// app/(app)/(stacks)/support/index.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Linking,
  RefreshControl,
} from 'react-native';
import {
  LifeBuoy,
  Mail,
  Phone,
  MessageCircle,
  Plus,
  Send,
  Clock,
  X,
  ChevronRight,
} from 'lucide-react-native';
import api from '../../../../services/api';
import socketService from '../../../../services/socket';
import { useAuth } from '../../../../hooks/useAuth';
import { formatDate } from '../../../../utils/formatDate';
import { colors, spacing, typography, radius, shadows } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import KeyboardAwareModal from '../../../../components/ui/KeyboardAwareModal';
import StorlerLoader from '../../../../components/ui/StorlerLoader';

const CATEGORIES = [
  { value: 'TECHNICAL', label: 'Technical' },
  { value: 'BILLING', label: 'Billing' },
  { value: 'ACCOUNT', label: 'Account' },
  { value: 'FEATURE_REQUEST', label: 'Feature' },
  { value: 'GENERAL', label: 'General' },
];

const STATUS_STYLE = {
  OPEN: { bg: '#EFF6FF', fg: '#1D4ED8' },
  IN_PROGRESS: { bg: '#EEF2FF', fg: '#4338CA' },
  AWAITING_BUSINESS_RESPONSE: { bg: '#FFFBEB', fg: '#B45309' },
  RESOLVED: { bg: '#ECFDF5', fg: '#047857' },
  CLOSED: { bg: '#F1F5F9', fg: '#475569' },
};

export default function SupportScreen() {
  const { currentStore } = useAuth();
  const [channels, setChannels] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [category, setCategory] = useState('TECHNICAL');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [activeTicket, setActiveTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);

  const load = useCallback(async () => {
    try {
      const [chRes, tkRes] = await Promise.all([
        api.get('/support/channels').catch(() => ({ data: { data: null } })),
        api.get('/support/tickets', { params: { limit: 30 } }),
      ]);
      setChannels(chRes.data?.data || null);
      const list = tkRes.data?.data || [];
      setTickets(list);
      if (activeTicket) {
        const updated = list.find((t) => t._id === activeTicket._id);
        if (updated) setActiveTicket(updated);
      }
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to load support center');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTicket?._id]);

  useEffect(() => {
    load();
  }, []);

  // Join the private per-ticket Socket.IO room while a conversation is open
  // and listen for real-time replies & status updates strictly for this user's tickets.
  useEffect(() => {
    const ticketId = activeTicket?._id;
    if (ticketId) {
      socketService.emit('support:join-ticket', String(ticketId));
    }
    const handleLiveUpdate = (evt) => {
      if (!evt?.ticketId) return;
      load();
    };
    socketService.on('support:message', handleLiveUpdate);
    socketService.on('support:status', handleLiveUpdate);
    return () => {
      if (ticketId) {
        socketService.emit('support:leave-ticket', String(ticketId));
      }
      socketService.off('support:message', handleLiveUpdate);
      socketService.off('support:status', handleLiveUpdate);
    };
  }, [activeTicket?._id, load]);

  const handleCreate = async () => {
    if (!subject.trim() || !description.trim()) {
      Alert.alert('Required', 'Please enter both a subject and description.');
      return;
    }
    setSubmitting(true);
    try {
      const storeId = currentStore?._id || currentStore || undefined;
      const res = await api.post('/support/tickets', {
        category,
        subject: subject.trim(),
        description: description.trim(),
        storeId,
      });
      setShowCreate(false);
      setSubject('');
      setDescription('');
      setActiveTicket(res.data?.data || null);
      await load();
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not create ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async () => {
    if (!activeTicket || !replyText.trim()) return;
    setReplying(true);
    try {
      const res = await api.post(`/support/tickets/${activeTicket._id}/reply`, {
        body: replyText.trim(),
      });
      setActiveTicket(res.data?.data || activeTicket);
      setReplyText('');
      await load();
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not send reply');
    } finally {
      setReplying(false);
    }
  };

  const whatsappDigits = String(channels?.whatsappNumber || '').replace(/[^0-9]/g, '');

  return (
    <Screen
      header={
        <ScreenHeader
          title="Help & Support"
          showBack
          rightAction={
            <TouchableOpacity
              onPress={() => setShowCreate(true)}
              style={styles.newBtn}
              activeOpacity={0.8}
            >
              <Plus size={15} color="#FFFFFF" />
              <Text style={styles.newBtnText}>Ticket</Text>
            </TouchableOpacity>
          }
        />
      }
    >
      {loading ? (
        <StorlerLoader message="Loading Help & Support…" />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
            />
          }
        >
          {/* Channels */}
          <Text style={styles.sectionHeader}>CONTACT CHANNELS</Text>
          <View style={styles.channelGrid}>
            {channels?.enableEmail !== false && channels?.supportEmail ? (
              <TouchableOpacity
                style={styles.channelCard}
                onPress={() => Linking.openURL(`mailto:${channels.supportEmail}`)}
              >
                <Mail size={18} color="#5B4FE9" />
                <Text style={styles.channelLabel}>Email</Text>
                <Text style={styles.channelVal} numberOfLines={1}>
                  {channels.supportEmail}
                </Text>
              </TouchableOpacity>
            ) : null}
            {channels?.enableWhatsapp && whatsappDigits ? (
              <TouchableOpacity
                style={styles.channelCard}
                onPress={() => Linking.openURL(`https://wa.me/${whatsappDigits}`)}
              >
                <MessageCircle size={18} color="#059669" />
                <Text style={styles.channelLabel}>WhatsApp</Text>
                <Text style={styles.channelVal} numberOfLines={1}>
                  {channels.whatsappNumber}
                </Text>
              </TouchableOpacity>
            ) : null}
            {channels?.enablePhone && channels?.supportPhone ? (
              <TouchableOpacity
                style={styles.channelCard}
                onPress={() => Linking.openURL(`tel:${channels.supportPhone}`)}
              >
                <Phone size={18} color="#0284C7" />
                <Text style={styles.channelLabel}>Phone</Text>
                <Text style={styles.channelVal} numberOfLines={1}>
                  {channels.supportPhone}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {channels?.supportHours ? (
            <View style={styles.hoursBanner}>
              <Clock size={14} color="#5B4FE9" />
              <Text style={styles.hoursText}>
                {channels.supportHours} • {channels.responseSla || 'Fast response'}
              </Text>
            </View>
          ) : null}

          {/* Tickets */}
          <View style={styles.ticketsHeaderRow}>
            <Text style={styles.sectionHeader}>YOUR SUPPORT TICKETS ({tickets.length})</Text>
          </View>

          {tickets.length === 0 ? (
            <Card style={styles.emptyCard}>
              <LifeBuoy size={32} color={colors.gray[400]} />
              <Text style={styles.emptyTitle}>No tickets yet</Text>
              <Text style={styles.emptySub}>
                Tap "+ Ticket" above to reach Storler Support directly.
              </Text>
            </Card>
          ) : (
            tickets.map((t) => {
              const st = STATUS_STYLE[t.status] || STATUS_STYLE.OPEN;
              return (
                <TouchableOpacity
                  key={t._id}
                  style={styles.ticketCard}
                  onPress={() => setActiveTicket(t)}
                  activeOpacity={0.75}
                >
                  <View style={styles.ticketTop}>
                    <Text style={styles.ticketNum}>{t.ticketNumber}</Text>
                    <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                      <Text style={[styles.statusPillText, { color: st.fg }]}>
                        {String(t.status || '').replace(/_/g, ' ')}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.ticketSubject} numberOfLines={2}>
                    {t.subject}
                  </Text>
                  <View style={styles.ticketFoot}>
                    <Text style={styles.ticketMeta}>
                      {t.category} • {formatDate(t.lastMessageAt || t.createdAt)}
                    </Text>
                    <ChevronRight size={16} color={colors.gray[400]} />
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Create Ticket Modal — keyboard-aware across iOS & Android */}
      <KeyboardAwareModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        header={
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>New Support Ticket</Text>
            <TouchableOpacity onPress={() => setShowCreate(false)}>
              <X size={20} color={colors.gray[600]} />
            </TouchableOpacity>
          </View>
        }
        contentContainerStyle={{ padding: spacing[4] }}
      >
        <Text style={styles.fieldLabel}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {CATEGORIES.map((c) => {
              const active = category === c.value;
              return (
                <TouchableOpacity
                  key={c.value}
                  onPress={() => setCategory(c.value)}
                  style={[styles.catChip, active && styles.catChipActive]}
                >
                  <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                    {c.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
        <Input
          label="Subject *"
          value={subject}
          onChangeText={setSubject}
          placeholder="Brief summary of your issue"
        />
        <Input
          label="Description *"
          value={description}
          onChangeText={setDescription}
          placeholder="Describe what happened and how we can help…"
          multiline
          numberOfLines={4}
        />
        <Button
          variant="primary"
          fullWidth
          loading={submitting}
          onPress={handleCreate}
          style={{ marginTop: 12, marginBottom: 12 }}
        >
          Submit Support Ticket
        </Button>
      </KeyboardAwareModal>

      {/* Ticket Conversation Modal — pinned reply bar stays cleanly above keyboard */}
      <KeyboardAwareModal
        visible={Boolean(activeTicket)}
        onClose={() => setActiveTicket(null)}
        header={
          <View style={styles.sheetHeader}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.ticketNum}>{activeTicket?.ticketNumber}</Text>
              <Text style={styles.sheetTitle} numberOfLines={1}>
                {activeTicket?.subject}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setActiveTicket(null)}>
              <X size={20} color={colors.gray[600]} />
            </TouchableOpacity>
          </View>
        }
        footer={
          activeTicket?.status !== 'CLOSED' ? (
            <View style={styles.replyBar}>
              <TextInput
                style={styles.replyInput}
                placeholder="Write a reply…"
                placeholderTextColor={colors.gray[400]}
                value={replyText}
                onChangeText={setReplyText}
              />
              <TouchableOpacity
                style={styles.sendBtn}
                onPress={handleReply}
                disabled={replying || !replyText.trim()}
              >
                <Send size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ) : null
        }
        contentContainerStyle={{ padding: spacing[4] }}
      >
        {(activeTicket?.messages || []).map((m, i) => {
          const isAdmin = m.senderType === 'ADMIN';
          return (
            <View
              key={m._id || i}
              style={[styles.msgBubble, isAdmin ? styles.msgAdmin : styles.msgBiz]}
            >
              <Text style={styles.msgSender}>
                {isAdmin ? `${m.senderName || 'Storler Support'} (Support)` : m.senderName || 'You'}
              </Text>
              <Text style={styles.msgBody}>{m.body}</Text>
            </View>
          );
        })}
      </KeyboardAwareModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[10] },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#5B4FE9',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  newBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.gray[500],
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  channelGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  channelCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.gray[200],
    gap: 4,
    ...shadows.sm,
  },
  channelLabel: { fontSize: 11, fontWeight: '700', color: colors.gray[500] },
  channelVal: { fontSize: 13, fontWeight: '700', color: colors.gray[900] },
  hoursBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 18,
  },
  hoursText: { fontSize: 12, color: '#3730A3', fontWeight: '600', flex: 1 },
  ticketsHeaderRow: { marginBottom: 4 },
  emptyCard: { alignItems: 'center', padding: spacing[6], gap: 6 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: colors.gray[800] },
  emptySub: { fontSize: 12.5, color: colors.gray[500], textAlign: 'center' },
  ticketCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.gray[200],
    ...shadows.sm,
  },
  ticketTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ticketNum: { fontSize: 11, fontWeight: '800', color: '#5B4FE9', fontFamily: 'monospace' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  statusPillText: { fontSize: 10, fontWeight: '800' },
  ticketSubject: { fontSize: 14.5, fontWeight: '700', color: colors.gray[900], marginTop: 6 },
  ticketFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  ticketMeta: { fontSize: 11.5, color: colors.gray[500] },
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
    maxHeight: '82%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[4],
    backgroundColor: '#F5F3FF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  sheetTitle: { fontSize: 16, fontWeight: '800', color: colors.gray[900] },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.gray[700], marginBottom: 6 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.gray[100],
  },
  catChipActive: { backgroundColor: '#5B4FE9' },
  catChipText: { fontSize: 12, fontWeight: '600', color: colors.gray[700] },
  catChipTextActive: { color: '#FFFFFF' },
  msgBubble: { borderRadius: 12, padding: 12, marginBottom: 10, maxWidth: '88%' },
  msgAdmin: { backgroundColor: '#EEF2FF', alignSelf: 'flex-start' },
  msgBiz: { backgroundColor: '#F1F5F9', alignSelf: 'flex-end' },
  msgSender: { fontSize: 11, fontWeight: '700', color: colors.gray[600], marginBottom: 3 },
  msgBody: { fontSize: 13.5, color: colors.gray[900], lineHeight: 19 },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
    backgroundColor: colors.white,
  },
  replyInput: {
    flex: 1,
    backgroundColor: colors.gray[50],
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: colors.gray[900],
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#5B4FE9',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
