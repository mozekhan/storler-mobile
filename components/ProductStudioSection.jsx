import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  Image as ImageIcon,
  Sparkles,
  Check,
  RotateCcw,
  RefreshCw,
  Trash2,
} from 'lucide-react-native';
import StudioAndDocumentsService from '../services/studioAndDocumentsService';
import useSubscription from '../hooks/useSubscription';
import { colors, spacing, typography, radius } from '../constants/tokens';
import { getUserFriendlyErrorMessage, isUpgradeHandled } from '../utils/errorNormalizer';
import { PremiumFeatureBadge } from './subscription';

const STYLES_LIST = [
  'AUTO STUDIO',
  'CLEAN WHITE',
  'PREMIUM STUDIO',
  'NATURAL LIGHTING',
  'LIFESTYLE',
  'FUTURISTIC',
  'ADVERT POSTER',
  'LUXURY EDITORIAL',
  'NEON CYBER',
  'MINIMALIST PEDESTAL',
  'OUTDOOR SUNLIGHT',
  'SOCIAL MEDIA READY',
];

export default function ProductStudioSection({
  productId = null,
  productName = '',
  category = '',
  description = '',
  initialOriginalUrl = null,
  initialEnhancedUrl = null,
  initialActiveVersion = 'NONE',
  initialStyle = 'AUTO STUDIO',
  initialStatus = 'NONE',
  onStudioChange,
}) {
  const { hasFeature } = useSubscription();
  const hasStudioFeature = hasFeature('aiProductStudio');

  const [style, setStyle] = useState(initialStyle || 'AUTO STUDIO');
  const [originalUrl, setOriginalUrl] = useState(initialOriginalUrl || null);
  const [enhancedUrl, setEnhancedUrl] = useState(initialEnhancedUrl || null);
  const [activeVersion, setActiveVersion] = useState(initialActiveVersion || 'NONE');
  const [status, setStatus] = useState(initialStatus || 'NONE');
  const [jobId, setJobId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [viewMode, setViewMode] = useState(initialEnhancedUrl ? 'COMPARE' : 'ORIGINAL');
  const [note, setNote] = useState('');
  const pollRef = useRef(null);

  useEffect(() => {
    setOriginalUrl(initialOriginalUrl || null);
    setEnhancedUrl(initialEnhancedUrl || null);
    setActiveVersion(initialActiveVersion || 'NONE');
    setStatus(initialStatus || 'NONE');
    if (initialEnhancedUrl) setViewMode('COMPARE');
  }, [initialOriginalUrl, initialEnhancedUrl, initialActiveVersion, initialStatus]);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const emitChange = (patch) => {
    onStudioChange?.({
      originalImageUrl: patch.originalImageUrl ?? originalUrl,
      enhancedImageUrl: patch.enhancedImageUrl ?? enhancedUrl,
      activeImageVersion: patch.activeImageVersion ?? activeVersion,
      enhancementStyle: patch.enhancementStyle ?? style,
      lastJobId: patch.lastJobId ?? jobId,
      imageUrl:
        (patch.activeImageVersion ?? activeVersion) === 'ENHANCED' &&
        (patch.enhancedImageUrl ?? enhancedUrl)
          ? patch.enhancedImageUrl ?? enhancedUrl
          : patch.originalImageUrl ?? originalUrl,
    });
  };

  const startPollingJob = (jId) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const job = await StudioAndDocumentsService.getStudioJob(jId);
        setStatus(job.status);
        if (job.status === 'COMPLETED') {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setEnhancedUrl(job.enhancedImageUrl || null);
          setViewMode('COMPARE');
          setNote('AI studio image ready! Review and approve below.');
          emitChange({
            enhancedImageUrl: job.enhancedImageUrl,
            lastJobId: job._id,
          });
        } else if (job.status === 'FAILED' || job.status === 'CANCELLED') {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setNote(job.errorMessage || `Job ${job.status.toLowerCase()}`);
        }
      } catch {
        // Keep polling transiently
      }
    }, 1800);
  };

  const pickAsset = async (useCamera) => {
    try {
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Camera permission is required to photograph products.');
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Photo library permission is required to choose an image.');
          return;
        }
      }

      const result = useCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];

      setUploading(true);
      setNote('');
      const uploaded = await StudioAndDocumentsService.uploadProductImage({
        uri: asset.uri,
        mimeType: asset.mimeType || 'image/jpeg',
        fileName: asset.fileName || `product-${Date.now()}.jpg`,
        productId,
        style,
        category,
        productName,
        description,
        autoEnhance: hasStudioFeature,
      });

      setOriginalUrl(uploaded.originalImageUrl);
      setActiveVersion('ORIGINAL');
      setJobId(uploaded.job?._id || null);
      setStatus(uploaded.job?.status || 'UPLOADED');
      emitChange({
        originalImageUrl: uploaded.originalImageUrl,
        activeImageVersion: 'ORIGINAL',
        lastJobId: uploaded.job?._id || null,
      });

      if (uploaded.aiQueued && uploaded.job?._id) {
        setNote('Enhancing in Storler AI Product Studio…');
        startPollingJob(uploaded.job._id);
      } else if (uploaded.aiIneligibleReason) {
        setNote(uploaded.aiIneligibleReason);
      }
    } catch (err) {
      if (!isUpgradeHandled(err)) {
        Alert.alert('Upload Failed', getUserFriendlyErrorMessage(err, 'Could not upload image. Please try again.'));
      }
    } finally {
      setUploading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!hasStudioFeature) {
      const useUpgradePromptStore = require('../stores/upgradePromptStore').default;
      useUpgradePromptStore.getState().showUpgrade({
        code: 'FEATURE_NOT_INCLUDED',
        title: 'Unlock AI Product Studio',
        message:
          'Transform ordinary product photos into studio-grade marketing visuals with AI Product Studio on the PRO plan.',
        feature: 'aiProductStudio',
        featureLabel: 'AI Product Studio',
        requiredPlan: 'PRO',
      });
      return;
    }
    try {
      setUploading(true);
      const job = await StudioAndDocumentsService.reprocessImage({
        productId,
        jobId,
        style,
        category,
      });
      setJobId(job._id);
      setStatus(job.status);
      setNote(`Regenerating in ${style}…`);
      startPollingJob(job._id);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Could not regenerate');
    } finally {
      setUploading(false);
    }
  };

  const handleApprove = async () => {
    if (!enhancedUrl) return;
    try {
      if (productId) {
        await StudioAndDocumentsService.approveEnhanced({ productId, jobId });
      } else if (jobId) {
        await StudioAndDocumentsService.approveEnhanced({ jobId });
      }
      setActiveVersion('ENHANCED');
      emitChange({ activeImageVersion: 'ENHANCED', enhancedImageUrl: enhancedUrl });
      setNote('AI Studio image approved as active catalogue photo.');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Could not approve image');
    }
  };

  const handleRestoreOriginal = async () => {
    try {
      if (productId) {
        await StudioAndDocumentsService.restoreOriginal({ productId });
      }
      setActiveVersion('ORIGINAL');
      emitChange({ activeImageVersion: 'ORIGINAL' });
      setNote('Restored original uploaded photo.');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Could not restore original');
    }
  };

  const handleDelete = async () => {
    Alert.alert('Remove Image', 'Remove product photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            if (productId) {
              await StudioAndDocumentsService.deleteProductImages(productId, 'all');
            }
            setOriginalUrl(null);
            setEnhancedUrl(null);
            setActiveVersion('NONE');
            setStatus('NONE');
            setJobId(null);
            emitChange({
              originalImageUrl: null,
              enhancedImageUrl: null,
              activeImageVersion: 'NONE',
              lastJobId: null,
            });
          } catch (err) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to delete');
          }
        },
      },
    ]);
  };

  const isProcessing = ['PENDING', 'UPLOADED', 'ANALYZING', 'PROCESSING'].includes(status);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Sparkles size={16} color={colors.primary} />
          <Text style={styles.title}>Storler AI Product Studio</Text>
        </View>
        {activeVersion !== 'NONE' && (
          <View style={[styles.badge, activeVersion === 'ENHANCED' ? styles.badgeEnhanced : styles.badgeOriginal]}>
            <Text style={styles.badgeText}>{activeVersion}</Text>
          </View>
        )}
      </View>

      {/* Capture / Upload buttons */}
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => pickAsset(true)} disabled={uploading}>
          <Camera size={16} color={colors.primary} />
          <Text style={styles.actionBtnText}>Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => pickAsset(false)} disabled={uploading}>
          <ImageIcon size={16} color={colors.primary} />
          <Text style={styles.actionBtnText}>Gallery</Text>
        </TouchableOpacity>
      </View>

      {/* Style selector */}
      <Text style={styles.subLabel}>Enhancement Style</Text>
      <View style={styles.chipRow}>
        {STYLES_LIST.map((st) => (
          <TouchableOpacity
            key={st}
            onPress={() => setStyle(st)}
            style={[styles.chip, style === st && styles.chipActive]}
          >
            <Text style={[styles.chipText, style === st && styles.chipTextActive]}>{st}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {(uploading || isProcessing) && (
        <View style={styles.progressBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.progressText}>
            {uploading ? 'Uploading photo…' : `AI Studio: ${status}…`}
          </Text>
        </View>
      )}

      {!!note && <Text style={styles.noteText}>{note}</Text>}

      {/* Previews & Before / After comparison */}
      {(originalUrl || enhancedUrl) && (
        <View style={styles.previewWrap}>
          {originalUrl && enhancedUrl && (
            <View style={styles.modeRow}>
              {['COMPARE', 'ORIGINAL', 'ENHANCED'].map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => setViewMode(m)}
                  style={[styles.modePill, viewMode === m && styles.modePillActive]}
                >
                  <Text style={[styles.modePillText, viewMode === m && styles.modePillTextActive]}>
                    {m === 'COMPARE' ? 'Before / After' : m === 'ORIGINAL' ? 'Original' : 'AI Studio'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {viewMode === 'COMPARE' && originalUrl && enhancedUrl ? (
            <View style={styles.compareRow}>
              <View style={styles.compareCol}>
                <Text style={styles.compareLabel}>Original</Text>
                <Image source={{ uri: originalUrl }} style={styles.compareImg} resizeMode="contain" />
              </View>
              <View style={styles.compareCol}>
                <Text style={[styles.compareLabel, { color: colors.primary }]}>AI Studio</Text>
                <Image source={{ uri: enhancedUrl }} style={styles.compareImg} resizeMode="contain" />
              </View>
            </View>
          ) : (
            <Image
              source={{ uri: viewMode === 'ENHANCED' && enhancedUrl ? enhancedUrl : originalUrl || enhancedUrl }}
              style={styles.singleImg}
              resizeMode="contain"
            />
          )}

          {/* Review Actions */}
          <View style={styles.reviewRow}>
            {enhancedUrl && activeVersion !== 'ENHANCED' && (
              <TouchableOpacity style={[styles.reviewBtn, styles.approveBtn]} onPress={handleApprove}>
                <Check size={14} color="#fff" />
                <Text style={styles.approveBtnText}>Approve & Use</Text>
              </TouchableOpacity>
            )}
            {originalUrl && activeVersion === 'ENHANCED' && (
              <TouchableOpacity style={styles.reviewBtn} onPress={handleRestoreOriginal}>
                <RotateCcw size={14} color={colors.gray[700]} />
                <Text style={styles.reviewBtnText}>Restore Original</Text>
              </TouchableOpacity>
            )}
            {originalUrl && (
              <TouchableOpacity style={styles.reviewBtn} onPress={handleRegenerate} disabled={isProcessing}>
                <RefreshCw size={14} color={colors.primary} />
                <Text style={[styles.reviewBtnText, { color: colors.primary }]}>Regenerate</Text>
                {!hasStudioFeature && <PremiumFeatureBadge plan="PRO" locked />}
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.reviewBtn} onPress={handleDelete}>
              <Trash2 size={14} color={colors.error} />
              <Text style={[styles.reviewBtnText, { color: colors.error }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#F8F9FF',
    borderWidth: 1,
    borderColor: '#E0E7FF',
    borderRadius: radius.lg,
    padding: spacing[3],
    marginBottom: spacing[4],
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  title: {
    fontSize: typography.size.sm,
    fontWeight: '700',
    color: colors.gray[900],
  },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  badgeEnhanced: { backgroundColor: '#DCFCE7' },
  badgeOriginal: { backgroundColor: '#E2E8F0' },
  badgeText: { fontSize: 10, fontWeight: '700', color: colors.gray[800] },
  btnRow: { flexDirection: 'row', gap: spacing[2], marginBottom: spacing[3] },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 10,
  },
  actionBtnText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  subLabel: { fontSize: 11, fontWeight: '600', color: colors.gray[600], marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing[2] },
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 10, fontWeight: '600', color: colors.gray[700] },
  chipTextActive: { color: colors.white },
  progressBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  progressText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  noteText: { fontSize: 11, color: colors.gray[600], marginBottom: 6 },
  previewWrap: { marginTop: spacing[2] },
  modeRow: { flexDirection: 'row', gap: 6, marginBottom: spacing[2] },
  modePill: {
    flex: 1,
    paddingVertical: 5,
    alignItems: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  modePillActive: { backgroundColor: colors.primary + '15', borderColor: colors.primary },
  modePillText: { fontSize: 11, fontWeight: '600', color: colors.gray[600] },
  modePillTextActive: { color: colors.primary },
  compareRow: { flexDirection: 'row', gap: 8 },
  compareCol: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  compareLabel: { fontSize: 10, fontWeight: '700', color: colors.gray[500], textAlign: 'center', marginBottom: 4 },
  compareImg: { width: '100%', height: 120, borderRadius: radius.sm },
  singleImg: {
    width: '100%',
    height: 170,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  reviewRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing[2] },
  reviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  reviewBtnText: { fontSize: 12, fontWeight: '600', color: colors.gray[700] },
  approveBtn: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
  approveBtnText: { fontSize: 12, fontWeight: '700', color: colors.white },
});
