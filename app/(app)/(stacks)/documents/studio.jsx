// app/(app)/(stacks)/documents/studio.jsx
import React, { useEffect, useState, useCallback } from 'react';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import { ScreenPermissionGuard } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Switch,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams } from 'expo-router';
import {
  Sparkles,
  Palette,
  Layout,
  Layers,
  Building2,
  Star,
  Save,
  Wand2,
  Check,
  BookOpen,
  FileText,
  Upload,
} from 'lucide-react-native';
import StudioAndDocumentsService from '../../../../services/studioAndDocumentsService';
import { colors, spacing, typography, radius } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';

export default function MobileDocumentDesignStudio() {
  const params = useLocalSearchParams();
  const initialType = String(params.type || 'CATALOGUE').toUpperCase() === 'QUOTATION' ? 'QUOTATION' : 'CATALOGUE';

  const [documentType, setDocumentType] = useState(initialType);
  const [activeTab, setActiveTab] = useState('templates'); // templates | colors | layout | brand | ai
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [meta, setMeta] = useState(null);
  const [templates, setTemplates] = useState({ official: [], custom: [], aiGenerated: [], all: [] });
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [design, setDesign] = useState(null);
  const [branding, setBranding] = useState(null);
  const [saveName, setSaveName] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiRefine, setAiRefine] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [m, tpls, br] = await Promise.all([
        StudioAndDocumentsService.getDesignStudioMeta(),
        StudioAndDocumentsService.listDesignTemplates(documentType),
        StudioAndDocumentsService.getDocumentBranding(),
      ]);
      setMeta(m);
      setTemplates(tpls);
      setBranding(br);
      const def = (tpls.all || []).find((t) => t.isDefault) || (tpls.official || [])[0] || null;
      if (def) {
        setSelectedTemplate(def);
        setDesign(def.designConfiguration);
        setSaveName(def.isOfficial ? `${def.name} Custom` : def.name);
      }
    } catch (err) {
      Alert.alert('Design Studio', err?.response?.data?.message || 'Failed to load Document Design Studio');
    } finally {
      setLoading(false);
    }
  }, [documentType]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateSection = (section, patch) => {
    setDesign((prev) => (prev ? { ...prev, [section]: { ...(prev[section] || {}), ...patch } } : prev));
  };

  const handleSaveTemplate = async () => {
    if (!design) return;
    setBusy(true);
    try {
      const created = await StudioAndDocumentsService.createDesignTemplate({
        name: saveName.trim() || `Custom ${documentType === 'QUOTATION' ? 'Quotation' : 'Catalogue'}`,
        description: selectedTemplate?.description || 'Customised mobile studio template',
        documentType,
        industry: branding?.industry || 'General Business',
        designConfiguration: design,
        ownership: 'BUSINESS',
      });
      Alert.alert('Saved', `Template "${created.name}" saved for reuse.`);
      loadAll();
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not save template');
    } finally {
      setBusy(false);
    }
  };

  const handleSetDefault = async (tpl) => {
    setBusy(true);
    try {
      await StudioAndDocumentsService.setDefaultDesignTemplate(tpl._id || tpl.code, documentType);
      Alert.alert('Default Updated', `"${tpl.name}" is now your default ${documentType.toLowerCase()} template.`);
      loadAll();
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not set default template');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBranding = async () => {
    if (!branding) return;
    setBusy(true);
    try {
      const updated = await StudioAndDocumentsService.updateDocumentBranding(branding);
      setBranding(updated);
      Alert.alert('Brand Saved', 'Your business branding has been updated for all catalogues & quotations.');
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to save brand identity');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadLogo = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Please allow photo library access to upload your business logo.');
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.85,
      });
      if (picked.canceled || !picked.assets?.[0]) return;

      setBusy(true);
      const uploaded = await StudioAndDocumentsService.uploadDocumentBrandLogo(picked.assets[0], 'logo');
      setBranding((prev) => ({ ...(prev || {}), logoUrl: uploaded.url }));
      Alert.alert('Logo Uploaded', 'Your business logo has been updated for document templates.');
    } catch (err) {
      Alert.alert('Upload Failed', err?.response?.data?.message || 'Could not upload logo. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) {
      Alert.alert('Prompt Required', 'Describe the design style, colours, and layout you want.');
      return;
    }
    setBusy(true);
    try {
      const res = await StudioAndDocumentsService.aiGenerateDesignTemplate({
        documentType,
        prompt: aiPrompt.trim(),
        industry: branding?.industry,
      });
      setDesign(res.designConfiguration);
      setSaveName(res.name);
      Alert.alert('AI Design Ready', `Generated "${res.name}". Review the preview above and tap Save Template to keep it.`);
    } catch (err) {
      Alert.alert('AI Studio Error', err?.response?.data?.message || 'Failed to generate template');
    } finally {
      setBusy(false);
    }
  };

  const handleAiRefine = async () => {
    if (!aiRefine.trim() || !design) return;
    setBusy(true);
    try {
      const res = await StudioAndDocumentsService.aiRefineDesignTemplate({
        documentType,
        designConfiguration: design,
        instruction: aiRefine.trim(),
      });
      setDesign(res.designConfiguration);
      setAiRefine('');
      Alert.alert('Refined', res.changeSummary || 'Updated your design configuration.');
    } catch (err) {
      Alert.alert('AI Studio Error', err?.response?.data?.message || 'Failed to refine design');
    } finally {
      setBusy(false);
    }
  };

  const dColors = design?.colors || {};

  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.DOCUMENT_TEMPLATE_MANAGE]}
      title="Design Studio Restricted"
      message="Your current role does not have permission to customize document templates or branding. Contact your business administrator for assistance."
    >
    <Screen scroll={false} padded={false} keyboardAvoiding header={<ScreenHeader title="Document Design Studio" showBack />}>
      {loading || !design ? (
        <View style={styles.center}>
          <StorlerLoader />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Document Type Switcher */}
          <View style={styles.typeToggle}>
            <TouchableOpacity
              style={[styles.typeBtn, documentType === 'CATALOGUE' && styles.typeBtnActive]}
              onPress={() => setDocumentType('CATALOGUE')}
            >
              <BookOpen size={15} color={documentType === 'CATALOGUE' ? '#fff' : colors.gray[700]} />
              <Text style={[styles.typeBtnText, documentType === 'CATALOGUE' && styles.typeBtnTextActive]}>
                Catalogues ({templates.official?.length || 15})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeBtn, documentType === 'QUOTATION' && styles.typeBtnActive]}
              onPress={() => setDocumentType('QUOTATION')}
            >
              <FileText size={15} color={documentType === 'QUOTATION' ? '#fff' : colors.gray[700]} />
              <Text style={[styles.typeBtnText, documentType === 'QUOTATION' && styles.typeBtnTextActive]}>
                Quotations (10+)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Compact Live Visual Preview Card */}
          <View
            style={[
              styles.previewFrame,
              {
                backgroundColor: dColors.background || '#FFFFFF',
                borderColor: dColors.border || '#E2E8F0',
              },
            ]}
          >
            <View style={[styles.previewHeader, { backgroundColor: dColors.primary || '#5145CD' }]}>
              <Text style={styles.previewBizName} numberOfLines={1}>
                {branding?.tradingName || branding?.name || 'Storler Enterprise'}
              </Text>
              <Text style={styles.previewDocBadge}>
                {documentType === 'QUOTATION' ? 'QUOTATION' : 'CATALOGUE'} • {design.page?.size} {design.page?.orientation}
              </Text>
            </View>
            <View style={styles.previewBody}>
              <View style={styles.previewMetaRow}>
                <Text style={[styles.previewHeading, { color: dColors.heading || '#111827' }]}>
                  {saveName || selectedTemplate?.name}
                </Text>
                <Text style={[styles.previewAccent, { color: dColors.priceHighlight || dColors.primary }]}>
                  {design.layout?.type?.replace(/_/g, ' ')}
                </Text>
              </View>
              <View style={styles.previewMiniGrid}>
                {[0, 1, 2].map((i) => (
                  <View
                    key={i}
                    style={[
                      styles.previewMiniCard,
                      {
                        backgroundColor: dColors.surface || '#F8FAFC',
                        borderColor: dColors.border || '#E2E8F0',
                      },
                    ]}
                  >
                    <View style={[styles.previewMiniBar, { backgroundColor: dColors.accent || dColors.primary }]} />
                    <View style={[styles.previewMiniLine, { backgroundColor: dColors.heading || '#334155', opacity: 0.4 }]} />
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Studio Control Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
            {[
              { id: 'templates', label: 'Templates', icon: Layers },
              { id: 'colors', label: 'Colours', icon: Palette },
              { id: 'layout', label: 'Layout', icon: Layout },
              { id: 'brand', label: 'Brand', icon: Building2 },
              { id: 'ai', label: 'AI Studio', icon: Sparkles },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => setActiveTab(t.id)}
                  style={[styles.tabPill, active && styles.tabPillActive]}
                >
                  <Icon size={14} color={active ? '#fff' : colors.gray[700]} />
                  <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* TAB: TEMPLATES */}
          {activeTab === 'templates' && (
            <View style={{ gap: spacing[2] }}>
              {(templates.all || []).map((tpl) => {
                const tid = tpl._id || tpl.code;
                const isSel = String(selectedTemplate?._id || selectedTemplate?.code) === String(tid);
                const tc = tpl.designConfiguration?.colors || {};
                return (
                  <TouchableOpacity
                    key={tid}
                    activeOpacity={0.8}
                    onPress={() => {
                      setSelectedTemplate(tpl);
                      setDesign(tpl.designConfiguration);
                      setSaveName(tpl.isOfficial ? `${tpl.name} Custom` : tpl.name);
                    }}
                  >
                    <Card style={[styles.tplCard, isSel && styles.tplCardActive]}>
                      <View style={styles.tplHeader}>
                        <View style={styles.swatchRow}>
                          <View style={[styles.swatchDot, { backgroundColor: tc.primary || '#5145CD' }]} />
                          <View style={[styles.swatchDot, { backgroundColor: tc.secondary || '#1E293B' }]} />
                          <View style={[styles.swatchDot, { backgroundColor: tc.accent || '#10B981' }]} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.tplName}>{tpl.name}</Text>
                          <Text style={styles.tplMeta}>{tpl.industry} • {tpl.designConfiguration?.layout?.type?.replace(/_/g, ' ')}</Text>
                        </View>
                        {tpl.isDefault ? (
                          <View style={styles.defaultPill}>
                            <Check size={11} color="#15803D" />
                            <Text style={styles.defaultPillText}>Default</Text>
                          </View>
                        ) : (
                          <TouchableOpacity onPress={() => handleSetDefault(tpl)} style={styles.setDefBtn}>
                            <Star size={12} color={colors.primary} />
                            <Text style={styles.setDefText}>Default</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                      <Text style={styles.tplDesc} numberOfLines={2}>{tpl.description}</Text>
                    </Card>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* TAB: COLOURS */}
          {activeTab === 'colors' && (
            <Card>
              <Text style={styles.sectionTitle}>15 Professional Brand Palettes</Text>
              <View style={{ gap: 8, marginTop: 8 }}>
                {(meta?.predefinedPalettes || []).map((pal) => (
                  <TouchableOpacity
                    key={pal.id}
                    style={styles.paletteRow}
                    onPress={() => updateSection('colors', pal.colors)}
                  >
                    <View style={styles.swatchRow}>
                      <View style={[styles.swatchDot, { backgroundColor: pal.colors.primary }]} />
                      <View style={[styles.swatchDot, { backgroundColor: pal.colors.secondary }]} />
                      <View style={[styles.swatchDot, { backgroundColor: pal.colors.accent }]} />
                    </View>
                    <Text style={styles.paletteName}>{pal.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          {/* TAB: LAYOUT */}
          {activeTab === 'layout' && (
            <Card style={{ gap: 12 }}>
              <Text style={styles.sectionTitle}>Page & Layout Settings</Text>
              <View style={styles.chipGroup}>
                {['A4', 'A5', 'LETTER'].map((sz) => (
                  <TouchableOpacity
                    key={sz}
                    style={[styles.optChip, design.page?.size === sz && styles.optChipActive]}
                    onPress={() => updateSection('page', { size: sz })}
                  >
                    <Text style={[styles.optChipText, design.page?.size === sz && styles.optChipTextActive]}>{sz}</Text>
                  </TouchableOpacity>
                ))}
                {['PORTRAIT', 'LANDSCAPE'].map((ori) => (
                  <TouchableOpacity
                    key={ori}
                    style={[styles.optChip, design.page?.orientation === ori && styles.optChipActive]}
                    onPress={() => updateSection('page', { orientation: ori })}
                  >
                    <Text style={[styles.optChipText, design.page?.orientation === ori && styles.optChipTextActive]}>{ori}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.subLabel}>Columns / Structure</Text>
              <View style={styles.chipGroup}>
                {[
                  { type: 'TABLE', cols: 1, label: 'Table' },
                  { type: 'SINGLE_COLUMN', cols: 1, label: '1 Col' },
                  { type: 'TWO_COLUMN', cols: 2, label: '2 Cols' },
                  { type: 'THREE_COLUMN', cols: 3, label: '3 Cols' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.type}
                    style={[styles.optChip, design.layout?.type === opt.type && styles.optChipActive]}
                    onPress={() => updateSection('layout', { type: opt.type, columns: opt.cols })}
                  >
                    <Text style={[styles.optChipText, design.layout?.type === opt.type && styles.optChipTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Show Cover Page</Text>
                <Switch
                  value={Boolean(design.sections?.showCoverPage)}
                  onValueChange={(v) => updateSection('sections', { showCoverPage: v })}
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Show Prices</Text>
                <Switch
                  value={Boolean(design.content?.showPrices)}
                  onValueChange={(v) => updateSection('content', { showPrices: v })}
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Show Page Numbers</Text>
                <Switch
                  value={Boolean(design.sections?.showPageNumbers)}
                  onValueChange={(v) => updateSection('sections', { showPageNumbers: v })}
                />
              </View>
            </Card>
          )}

          {/* TAB: BRAND */}
          {activeTab === 'brand' && branding && (
            <Card style={{ gap: 8 }}>
              <Text style={styles.sectionTitle}>Business Document Identity</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }}>
                {branding.logoUrl ? (
                  <Image
                    source={{ uri: branding.logoUrl }}
                    style={{ width: 58, height: 58, borderRadius: 12, borderWidth: 1, borderColor: colors.gray[200], backgroundColor: '#FFFFFF' }}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={{ width: 58, height: 58, borderRadius: 12, borderWidth: 1, borderColor: colors.gray[200], backgroundColor: colors.gray[100], alignItems: 'center', justifyContent: 'center' }}>
                    <Building2 size={22} color={colors.gray[400]} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={busy}
                    onPress={handleUploadLogo}
                    icon={<Upload size={14} color={colors.primary} />}
                  >
                    {branding.logoUrl ? 'Change Business Logo' : 'Upload Business Logo'}
                  </Button>
                </View>
              </View>
              <Input label="Business Name" value={branding.name || ''} onChangeText={(v) => setBranding({ ...branding, name: v })} />
              <Input label="Slogan" value={branding.slogan || ''} onChangeText={(v) => setBranding({ ...branding, slogan: v })} placeholder="Your brand tagline" />
              <Input label="Industry" value={branding.industry || ''} onChangeText={(v) => setBranding({ ...branding, industry: v })} />
              <Input label="Phone" value={branding.phone || ''} onChangeText={(v) => setBranding({ ...branding, phone: v })} />
              <Input label="Email" value={branding.email || ''} onChangeText={(v) => setBranding({ ...branding, email: v })} />
              <Input label="Address" value={branding.address || ''} onChangeText={(v) => setBranding({ ...branding, address: v })} />
              <Button variant="primary" fullWidth loading={busy} onPress={handleSaveBranding}>
                Save Brand Identity
              </Button>
            </Card>
          )}

          {/* TAB: AI STUDIO */}
          {activeTab === 'ai' && (
            <Card style={{ gap: 10 }}>
              <Text style={styles.sectionTitle}>AI Design Studio</Text>
              <Text style={styles.aiHint}>
                Describe your ideal colours, layout, and industry. AI creates a validated template without changing any prices or totals.
              </Text>
              <Input
                label="Generate New Template"
                value={aiPrompt}
                onChangeText={setAiPrompt}
                placeholder="e.g. Luxury black and gold catalogue with serif headings"
                multiline
              />
              <Button variant="primary" fullWidth loading={busy} onPress={handleAiGenerate} icon={<Wand2 size={16} color="#fff" />}>
                Generate with AI
              </Button>

              <Input
                label="Refine Current Design"
                value={aiRefine}
                onChangeText={setAiRefine}
                placeholder="e.g. Change primary colour to emerald green and use 3 columns"
              />
              <Button variant="secondary" fullWidth loading={busy} onPress={handleAiRefine}>
                Apply AI Refinement
              </Button>
            </Card>
          )}

          {/* Save Custom Template Bar */}
          <Card style={{ marginTop: spacing[3], gap: 8 }}>
            <Input
              label="Save Customised Template Name"
              value={saveName}
              onChangeText={setSaveName}
              placeholder="My Brand Template"
            />
            <Button
              variant="primary"
              fullWidth
              loading={busy}
              onPress={handleSaveTemplate}
              icon={<Save size={16} color="#fff" />}
            >
              Save Reusable Template
            </Button>
          </Card>
        </ScrollView>
      )}
    </Screen>
    </ScreenPermissionGuard>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing[4], paddingBottom: spacing[10] },
  typeToggle: { flexDirection: 'row', gap: 8, marginBottom: spacing[3] },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.lg,
    backgroundColor: colors.gray[100],
  },
  typeBtnActive: { backgroundColor: colors.primary },
  typeBtnText: { fontSize: 12, fontWeight: '700', color: colors.gray[700] },
  typeBtnTextActive: { color: '#fff' },
  previewFrame: {
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: spacing[3],
  },
  previewHeader: { padding: 12 },
  previewBizName: { color: '#fff', fontSize: 14, fontWeight: '800' },
  previewDocBadge: { color: 'rgba(255,255,255,0.85)', fontSize: 10, fontWeight: '600', marginTop: 2 },
  previewBody: { padding: 12, gap: 10 },
  previewMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  previewHeading: { fontSize: 13, fontWeight: '700' },
  previewAccent: { fontSize: 11, fontWeight: '700' },
  previewMiniGrid: { flexDirection: 'row', gap: 8 },
  previewMiniCard: { flex: 1, height: 52, borderRadius: 6, borderWidth: 1, padding: 6, justifyContent: 'space-between' },
  previewMiniBar: { height: 18, borderRadius: 3, opacity: 0.25 },
  previewMiniLine: { height: 6, borderRadius: 3, width: '75%' },
  tabsScroll: { gap: 8, paddingBottom: spacing[3] },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
  },
  tabPillActive: { backgroundColor: colors.primary },
  tabPillText: { fontSize: 12, fontWeight: '600', color: colors.gray[700] },
  tabPillTextActive: { color: '#fff' },
  tplCard: { borderWidth: 1, borderColor: colors.border },
  tplCardActive: { borderColor: colors.primary, backgroundColor: '#EEF2FF' },
  tplHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swatchRow: { flexDirection: 'row', gap: 4 },
  swatchDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: '#E5E7EB' },
  tplName: { fontSize: 13, fontWeight: '700', color: colors.gray[900] },
  tplMeta: { fontSize: 11, color: colors.gray[500] },
  tplDesc: { fontSize: 11, color: colors.gray[600], marginTop: 6 },
  defaultPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  defaultPillText: { fontSize: 10, fontWeight: '700', color: '#15803D' },
  setDefBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: '#EEF2FF' },
  setDefText: { fontSize: 10, fontWeight: '700', color: colors.primary },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.gray[900] },
  subLabel: { fontSize: 12, fontWeight: '600', color: colors.gray[700] },
  paletteRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.gray[100] },
  paletteName: { fontSize: 12, fontWeight: '600', color: colors.gray[800] },
  chipGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.gray[100] },
  optChipActive: { backgroundColor: colors.primary },
  optChipText: { fontSize: 11, fontWeight: '600', color: colors.gray[700] },
  optChipTextActive: { color: '#fff' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  switchLabel: { fontSize: 13, color: colors.gray[800] },
  aiHint: { fontSize: 12, color: colors.gray[600], lineHeight: 18 },
});
