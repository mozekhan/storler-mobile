import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Sparkles, Send } from 'lucide-react-native';
import { colors, spacing, typography, radius, shadows } from '../../../../constants/tokens';
import reportService from '../../../../services/reportService';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import { ScreenPermissionGuard } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';

const PROMPTS = [
  'How is my business performing this month?',
  'Am I profitable?',
  'Which products generated the highest profit?',
  'How much money do customers owe me?',
  'What are my biggest expenses?',
];

export default function AiAssistantScreen() {
  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.REPORT_AI_READ, Permissions.REPORT_BUSINESS_READ]}
      title="Access Restricted"
      message="Your current role does not permit access to the AI Business Adviser. Please contact your business administrator for assistance."
    >
      <AiAssistantScreenContent />
    </ScreenPermissionGuard>
  );
}

function AiAssistantScreenContent() {
  const [insightsData, setInsightsData] = useState(null);
  const [question, setQuestion] = useState('');
  const [answerData, setAnswerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');

  const loadInsights = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await reportService.getAiInsights({ period: 'this_month' });
      setInsightsData(res);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load AI insights');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  const ask = async (qText) => {
    const q = (qText ?? question).trim();
    if (!q) return;
    setAsking(true);
    setError('');
    try {
      const res = await reportService.queryAiAssistant(q, { period: 'this_month' });
      setAnswerData(res);
    } catch (err) {
      setError(err?.response?.data?.message || 'Query failed');
    } finally {
      setAsking(false);
    }
  };

  return (
    <Screen scroll={false} padded={false} header={<ScreenHeader title="AI Business Adviser" showBack />}>
      <FlatList
        data={insightsData?.insights || []}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <View style={styles.askCard}>
              <View style={styles.rowGap}>
                <Sparkles size={18} color={colors.primary} />
                <Text style={styles.heading}>Ask Storler AI</Text>
              </View>
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  placeholder="Ask about profit, stock, expenses, debt..."
                  value={question}
                  onChangeText={setQuestion}
                  placeholderTextColor={colors.gray[400]}
                />
                <TouchableOpacity
                  style={styles.sendBtn}
                  disabled={asking}
                  onPress={() => ask()}
                >
                  {asking ? <ActivityIndicator size="small" color="#fff" /> : <Send size={16} color="#fff" />}
                </TouchableOpacity>
              </View>
              <View style={styles.promptsWrap}>
                {PROMPTS.map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={styles.promptChip}
                    onPress={() => {
                      setQuestion(p);
                      ask(p);
                    }}
                  >
                    <Text style={styles.promptText}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {Boolean(error) && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {answerData && (
              <View style={styles.answerCard}>
                <Text style={styles.answerMeta}>
                  Q: {answerData.question} ({answerData.aiProvider})
                </Text>
                <Text style={styles.answerBody}>{answerData.answer}</Text>
              </View>
            )}

            {insightsData?.executiveSummary && (
              <View style={styles.execCard}>
                <Text style={styles.execTitle}>Executive Summary ({insightsData.aiProvider})</Text>
                <Text style={styles.execText}>{insightsData.executiveSummary}</Text>
              </View>
            )}

            {loading && <ActivityIndicator style={{ marginVertical: spacing[4] }} color={colors.primary} />}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.insightCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.catBadge}>{item.category}</Text>
              <Text style={styles.sevBadge}>{item.severity} · {item.confidenceLevel}</Text>
            </View>
            <Text style={styles.issueTitle}>{item.issueOrOpportunity}</Text>
            <Text style={styles.issueExplain}>{item.explanation}</Text>
            <Text style={styles.issueAction}>Action: {item.suggestedAction}</Text>
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[12] },
  askCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    ...shadows.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginBottom: spacing[3] },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing[1] },
  heading: { fontSize: typography.size.md, fontWeight: '700', color: colors.gray[900] },
  inputRow: { flexDirection: 'row', gap: spacing[2] },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    fontSize: typography.size.sm,
    color: colors.gray[900],
  },
  sendBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing[4],
    justifyContent: 'center',
    alignItems: 'center',
  },
  promptsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginTop: spacing[3] },
  promptChip: {
    backgroundColor: colors.gray[100],
    borderRadius: radius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
  },
  promptText: { fontSize: typography.size.xs, color: colors.gray[700] },
  errorBox: { backgroundColor: '#FEE2E2', padding: spacing[3], borderRadius: radius.md, marginBottom: spacing[3] },
  errorText: { fontSize: typography.size.xs, color: colors.error },
  answerCard: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
  },
  answerMeta: { fontSize: typography.size.xs, fontWeight: '700', color: colors.primaryDark, marginBottom: spacing[1] },
  answerBody: { fontSize: typography.size.sm, color: colors.gray[900], lineHeight: 20 },
  execCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    ...shadows.sm,
  },
  execTitle: { fontSize: typography.size.sm, fontWeight: '700', color: colors.gray[900], marginBottom: spacing[1] },
  execText: { fontSize: typography.size.xs, color: colors.gray[700], lineHeight: 18 },
  insightCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    ...shadows.sm,
  },
  catBadge: { fontSize: typography.size.xs, fontWeight: '700', color: colors.primary },
  sevBadge: { fontSize: typography.size.xs, color: colors.gray[500] },
  issueTitle: { fontSize: typography.size.sm, fontWeight: '700', color: colors.gray[900], marginTop: 4 },
  issueExplain: { fontSize: typography.size.xs, color: colors.gray[600], marginTop: 4 },
  issueAction: { fontSize: typography.size.xs, color: colors.primaryDark, fontWeight: '600', marginTop: 6 },
});
