import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Switch,
  Alert,
  Share,
} from 'react-native';
import { Plus, FileDown, Share2, Copy, Archive, X } from 'lucide-react-native';
import StudioAndDocumentsService from '../../../../services/studioAndDocumentsService';
import { colors, spacing, typography, radius } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import KeyboardAwareModal from '../../../../components/ui/KeyboardAwareModal';
import { PermissionAction } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';
import PaginationBar from '../../../../components/ui/PaginationBar';
import api from '../../../../services/api';

const TEMPLATES = ['CLASSIC', 'PREMIUM', 'WHOLESALE_PRICE_LIST', 'RETAIL'];

export default function CataloguesMobileScreen() {
  const [catalogues, setCatalogues] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 15 });
  const [availableTemplates, setAvailableTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    template: 'CLASSIC',
    category: '',
    brand: '',
    inStockOnly: false,
    showPrices: true,
    showStockQty: true,
    preferEnhancedImages: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, tpls] = await Promise.all([
        api.get('/v1/catalogues', { params: { page, limit: 15 } }),
        StudioAndDocumentsService.listDesignTemplates('CATALOGUE').catch(() => ({ all: [] })),
      ]);
      setCatalogues(res.data?.data || []);
      const pg = res.data?.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 15 });
      const allTpls = tpls?.all || [];
      setAvailableTemplates(allTpls);
      const defTpl = allTpls.find((t) => t.isDefault) || allTpls[0];
      if (defTpl) {
        setForm((f) => ({ ...f, template: f.template === 'CLASSIC' ? (defTpl._id || defTpl.code) : f.template }));
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to load catalogues');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    if (!form.title.trim()) {
      Alert.alert('Validation', 'Please enter a catalogue title');
      return;
    }
    setCreating(true);
    try {
      await StudioAndDocumentsService.createCatalogue({
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        template: form.template,
        selectedTemplateId: form.template,
        generateImmediately: true,
        filters: {
          ...(form.category ? { category: form.category.trim() } : {}),
          ...(form.brand ? { brand: form.brand.trim() } : {}),
          inStockOnly: form.inStockOnly,
        },
        options: {
          showPrices: form.showPrices,
          showStockQty: form.showStockQty,
          preferEnhancedImages: form.preferEnhancedImages,
        },
      });
      setShowCreate(false);
      setForm({
        title: '',
        subtitle: '',
        template: 'CLASSIC',
        category: '',
        brand: '',
        inStockOnly: false,
        showPrices: true,
        showStockQty: true,
        preferEnhancedImages: true,
      });
      load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to generate catalogue');
    } finally {
      setCreating(false);
    }
  };

  const handleExportPdf = async (cat) => {
    setBusyId(cat._id);
    try {
      await StudioAndDocumentsService.downloadCataloguePdf(cat._id, cat.catalogueNumber || 'catalogue');
    } catch (err) {
      Alert.alert('PDF Export Error', err.message || 'Could not download PDF');
    } finally {
      setBusyId(null);
    }
  };

  const handleShareLink = async (cat) => {
    try {
      const shared = await StudioAndDocumentsService.shareCatalogue(cat._id);
      await Share.share({
        message: `${shared.title} (${shared.catalogueNumber}) — Share Token: ${shared.shareToken}`,
      });
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Could not share catalogue');
    }
  };

  const renderItem = ({ item }) => (
    <Card style={styles.card}>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={styles.catNum}>{item.catalogueNumber} • {item.template.replace(/_/g, ' ')}</Text>
          <Text style={styles.catTitle}>{item.title}</Text>
          <Text style={styles.catMeta}>
            {item.itemCount} products • {item.categoryCount} categories • {item.pdfExportCount || 0} PDF exports
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.chipBtn, styles.chipPrimary]}
          onPress={() => handleExportPdf(item)}
          disabled={busyId === item._id}
        >
          <FileDown size={14} color="#fff" />
          <Text style={styles.chipPrimaryText}>{busyId === item._id ? 'Exporting…' : 'PDF'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.chipBtn} onPress={() => handleShareLink(item)}>
          <Share2 size={14} color={colors.gray[700]} />
          <Text style={styles.chipBtnText}>Share</Text>
        </TouchableOpacity>
        <PermissionAction
          anyOf={[Permissions.CATALOGUE_CREATE]}
          restrictedTitle="Cannot Duplicate Catalogue"
          restrictedMessage="Your current role can view catalogues, but does not have permission to create or duplicate catalogues. Contact your business administrator for assistance."
          style={styles.chipBtn}
          onPress={async () => {
            await StudioAndDocumentsService.duplicateCatalogue(item._id);
            load();
          }}
        >
          <Copy size={14} color={colors.gray[700]} />
          <Text style={styles.chipBtnText}>Duplicate</Text>
        </PermissionAction>
        <PermissionAction
          anyOf={[Permissions.CATALOGUE_MANAGE]}
          compact
          restrictedTitle="Cannot Archive Catalogue"
          restrictedMessage="Your current role does not have permission to manage or archive product catalogues. Contact your business administrator for assistance."
          style={styles.chipBtn}
          onPress={async () => {
            await StudioAndDocumentsService.archiveCatalogue(item._id);
            load();
          }}
        >
          <Archive size={14} color={colors.error} />
        </PermissionAction>
      </View>
    </Card>
  );

  return (
    <Screen
      scroll={false}
      padded={false}
      header={
        <ScreenHeader
          title="Product Catalogues"
          showBack
          rightAction={
            <PermissionAction
              anyOf={[Permissions.CATALOGUE_CREATE]}
              compact
              restrictedTitle="Cannot Create Catalogue"
              restrictedMessage="Your current role can view product catalogues, but does not have permission to create new catalogues. Contact your business administrator for assistance."
              onPress={() => setShowCreate(true)}
              style={styles.addBtn}
            >
              <Plus size={18} color="#fff" />
            </PermissionAction>
          }
        />
      }
    >
      <FlatList
        data={catalogues}
        keyExtractor={(i) => i._id}
        renderItem={renderItem}
        refreshing={loading}
        onRefresh={load}
        contentContainerStyle={styles.listContent}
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
          !loading && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No product catalogues yet. Tap + to create your first branded PDF catalogue.</Text>
            </View>
          )
        }
      />

      <KeyboardAwareModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        header={
          <View style={[styles.sheetHead, { paddingHorizontal: 18, paddingTop: 16 }]}>
            <Text style={styles.sheetTitle}>New Product Catalogue</Text>
            <TouchableOpacity onPress={() => setShowCreate(false)}>
              <X size={20} color={colors.gray[600]} />
            </TouchableOpacity>
          </View>
        }
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 20 }}
      >
              <Input
                label="Catalogue Title *"
                value={form.title}
                onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
                placeholder="e.g. Q4 Wholesale & Retail Lookbook"
              />
              <Input
                label="Subtitle"
                value={form.subtitle}
                onChangeText={(v) => setForm((f) => ({ ...f, subtitle: v }))}
                placeholder="Optional tagline"
              />
              <Text style={styles.label}>Template ({availableTemplates.length || TEMPLATES.length} designs)</Text>
              <View style={styles.templateWrap}>
                {(availableTemplates.length > 0 ? availableTemplates : TEMPLATES.map((t) => ({ code: t, name: t.replace(/_/g, ' ') }))).map((t) => {
                  const tid = t._id || t.code;
                  return (
                    <TouchableOpacity
                      key={tid}
                      onPress={() => setForm((f) => ({ ...f, template: tid }))}
                      style={[styles.tplPill, form.template === tid && styles.tplPillActive]}
                    >
                      <Text style={[styles.tplText, form.template === tid && styles.tplTextActive]}>
                        {t.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Input
                label="Filter Category (Optional)"
                value={form.category}
                onChangeText={(v) => setForm((f) => ({ ...f, category: v }))}
                placeholder="Leave blank for all categories"
              />
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>In-stock products only</Text>
                <Switch value={form.inStockOnly} onValueChange={(v) => setForm((f) => ({ ...f, inStockOnly: v }))} />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Use AI Studio enhanced photos</Text>
                <Switch value={form.preferEnhancedImages} onValueChange={(v) => setForm((f) => ({ ...f, preferEnhancedImages: v }))} />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Show Prices</Text>
                <Switch value={form.showPrices} onValueChange={(v) => setForm((f) => ({ ...f, showPrices: v }))} />
              </View>
              <Button variant="primary" fullWidth loading={creating} onPress={handleCreate} style={{ marginTop: 12 }}>
                Generate Catalogue
              </Button>
      </KeyboardAwareModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBtn: { backgroundColor: colors.primary, padding: 8, borderRadius: radius.full },
  listContent: { padding: spacing[4], paddingBottom: spacing[8] },
  card: { marginBottom: spacing[3] },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  catNum: { fontSize: 11, fontWeight: '700', color: colors.primary },
  catTitle: { fontSize: 16, fontWeight: '700', color: colors.gray[900], marginTop: 2 },
  catMeta: { fontSize: 12, color: colors.gray[500], marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: spacing[3], flexWrap: 'wrap' },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.gray[100],
  },
  chipBtnText: { fontSize: 12, fontWeight: '600', color: colors.gray[700] },
  chipPrimary: { backgroundColor: colors.primary },
  chipPrimaryText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  empty: { padding: spacing[8], alignItems: 'center' },
  emptyText: { fontSize: 13, color: colors.gray[500], textAlign: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: spacing[4] },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: colors.gray[900] },
  label: { fontSize: 12, fontWeight: '600', color: colors.gray[700], marginBottom: 6 },
  templateWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  tplPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: colors.gray[200] },
  tplPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tplText: { fontSize: 11, fontWeight: '600', color: colors.gray[700] },
  tplTextActive: { color: '#fff' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  switchLabel: { fontSize: 13, color: colors.gray[800] },
});
