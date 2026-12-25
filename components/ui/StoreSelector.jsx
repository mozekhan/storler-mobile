import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Alert,
  StyleSheet,
  FlatList,
  TextInput,
  Animated,
  Easing,
  Pressable,
  Dimensions,
} from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  Store,
  ChevronDown,
  Check,
  X,
  Search,
  MapPin,
  Building2,
} from 'lucide-react-native';
import { useAuth } from '../../hooks/useAuth';
import { colors, spacing, typography, radius, shadows } from '../../constants/tokens';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function StoreSelector({ onPurple = false }) {
  const { user, currentStore, accessibleStores, switchStore } = useAuth();
  const insets = useSafeAreaInsets();

  const [modalVisible, setModalVisible] = useState(false);
  const [switchingId, setSwitchingId] = useState(null);
  const [search, setSearch] = useState('');

  const backdropAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const borderSpinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(borderSpinAnim, {
        toValue: 1,
        duration: 3600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [borderSpinAnim]);

  const borderRotate = borderSpinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const storesList = Array.isArray(accessibleStores) ? accessibleStores : [];

  const filteredStores = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return storesList;
    return storesList.filter(
      (s) =>
        String(s?.name || '').toLowerCase().includes(q) ||
        String(s?.code || '').toLowerCase().includes(q) ||
        String(s?.address?.city || '').toLowerCase().includes(q),
    );
  }, [storesList, search]);

  useEffect(() => {
    if (modalVisible) {
      backdropAnim.setValue(0);
      slideAnim.setValue(320);
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          speed: 18,
          bounciness: 4,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [modalVisible, backdropAnim, slideAnim]);

  if (user?.role !== 'SUPER_ADMIN' && storesList.length <= 1) {
    return null;
  }

  const closeModal = () => {
    if (switchingId) return;
    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 320,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setModalVisible(false);
      setSearch('');
    });
  };

  const handleStoreSelect = async (storeId) => {
    if (switchingId) return;
    if (storeId === currentStore?._id) {
      closeModal();
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSwitchingId(storeId);
    try {
      const result = await switchStore(storeId);
      if (result?.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setSwitchingId(null);
        closeModal();
      } else {
        setSwitchingId(null);
        Alert.alert('Switch Store Failed', result?.error || 'Could not switch store.');
      }
    } catch (error) {
      setSwitchingId(null);
      Alert.alert('Switch Store Failed', error?.message || 'Could not switch store.');
    }
  };

  const formatLocation = (store) => {
    const addr = store?.address;
    if (!addr) return null;
    if (typeof addr === 'string') return addr;
    return [addr.city, addr.state].filter(Boolean).join(', ') || addr.street || null;
  };

  const renderStoreItem = ({ item }) => {
    const isSelected = item._id === currentStore?._id;
    const isSwitchingThis = switchingId === item._id;
    const location = formatLocation(item);

    return (
      <TouchableOpacity
        style={[
          styles.storeCard,
          isSelected && styles.storeCardSelected,
          switchingId && !isSwitchingThis && { opacity: 0.55 },
        ]}
        onPress={() => handleStoreSelect(item._id)}
        disabled={Boolean(switchingId)}
        activeOpacity={0.78}
      >
        <View
          style={[
            styles.storeIconWrap,
            isSelected ? styles.storeIconWrapActive : styles.storeIconWrapIdle,
          ]}
        >
          <Store size={19} color={isSelected ? '#FFFFFF' : colors.primary} />
        </View>

        <View style={styles.storeInfo}>
          <View style={styles.storeNameRow}>
            <Text
              style={[styles.storeName, isSelected && styles.storeNameSelected]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            {isSelected && (
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>Active</Text>
              </View>
            )}
          </View>

          <View style={styles.storeMetaRow}>
            {item.code ? (
              <View style={styles.codePill}>
                <Text style={styles.codeText}>{item.code}</Text>
              </View>
            ) : null}
            {location ? (
              <View style={styles.locRow}>
                <MapPin size={11} color={colors.gray[400]} />
                <Text style={styles.locText} numberOfLines={1}>
                  {location}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.storeTrailing}>
          {isSwitchingThis ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : isSelected ? (
            <View style={styles.checkCircle}>
              <Check size={14} color="#FFFFFF" strokeWidth={3} />
            </View>
          ) : (
            <View style={styles.uncheckedCircle} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <View style={styles.animatedBorderShell}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.animatedBorderSpinner,
            { transform: [{ rotate: borderRotate }] },
          ]}
        >
          <Svg width="100%" height="100%" viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id="storeSelectorRing" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#10B981" />
                <Stop offset="25%" stopColor="#06B6D4" />
                <Stop offset="50%" stopColor="#F59E0B" />
                <Stop offset="75%" stopColor="#EC4899" />
                <Stop offset="100%" stopColor="#38BDF8" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#storeSelectorRing)" />
          </Svg>
        </Animated.View>

        <TouchableOpacity
          style={[
            styles.selectorButton,
            onPurple && styles.selectorButtonPurple,
            styles.selectorInnerPill,
          ]}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setModalVisible(true);
          }}
          activeOpacity={0.78}
        >
          <View style={[styles.selectorIconDot, onPurple && styles.selectorIconDotPurple]}>
            <Store size={14} color={onPurple ? '#059669' : colors.primary} />
          </View>
          <Text
            style={[styles.selectorText, onPurple && styles.selectorTextPurple]}
            numberOfLines={1}
          >
            {currentStore?.name || 'Select Store'}
          </Text>
          <ChevronDown size={15} color={onPurple ? '#059669' : colors.primary} />
        </TouchableOpacity>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeModal}
      >
        <View style={styles.modalRoot}>
          <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />
          </Animated.View>

          <Animated.View
            style={[
              styles.sheet,
              {
                paddingBottom: Math.max(insets.bottom, 16) + 8,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View style={styles.handle} />

            {/* Header */}
            <View style={styles.sheetHeader}>
              <View style={styles.headerTitleGroup}>
                <View style={styles.headerBadgeIcon}>
                  <Building2 size={18} color="#FFFFFF" />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Switch Store</Text>
                  <Text style={styles.modalSubtitle}>
                    {storesList.length} branch{storesList.length === 1 ? '' : 'es'} available
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={closeModal}
                disabled={Boolean(switchingId)}
                style={styles.closeBtn}
                accessibilityLabel="Close switch store modal"
              >
                <X size={18} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>

            {/* Search bar when user has 4+ stores */}
            {storesList.length >= 4 && (
              <View style={styles.searchWrap}>
                <Search size={16} color={colors.gray[400]} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search store by name, code or city..."
                  placeholderTextColor={colors.gray[400]}
                  value={search}
                  onChangeText={setSearch}
                  returnKeyType="search"
                />
                {search.length > 0 && (
                  <TouchableOpacity onPress={() => setSearch('')}>
                    <X size={15} color={colors.gray[400]} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Stores list */}
            <FlatList
              data={filteredStores}
              keyExtractor={(item) => item._id}
              renderItem={renderStoreItem}
              contentContainerStyle={styles.storeList}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={() => (
                <View style={styles.emptyWrap}>
                  <Store size={30} color={colors.gray[300]} />
                  <Text style={styles.emptyText}>
                    {search ? 'No matching stores found' : 'No stores available'}
                  </Text>
                </View>
              )}
            />

            {/* Switching banner */}
            {Boolean(switchingId) && (
              <View style={styles.switchingBanner}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.switchingText}>Switching store workspace...</Text>
              </View>
            )}
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  selectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    paddingLeft: 8,
    paddingRight: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primary + '25',
    gap: 6,
  },
  selectorIconDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.primaryDark || colors.primary,
    maxWidth: 145,
  },

  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    maxHeight: '78%',
    minHeight: 240,
    ...shadows.lg,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.gray[300],
    marginTop: 10,
    marginBottom: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    backgroundColor: '#F5F3FF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerBadgeIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  modalSubtitle: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
  },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray[50],
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: radius.lg,
    marginHorizontal: spacing[4],
    marginTop: spacing[3],
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.size.sm,
    color: colors.gray[900],
  },

  storeList: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[2],
    gap: 10,
  },
  storeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.gray[100],
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  storeCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft + '60',
  },
  storeIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeIconWrapActive: {
    backgroundColor: colors.primary,
  },
  storeIconWrapIdle: {
    backgroundColor: colors.primarySoft,
  },
  storeInfo: {
    flex: 1,
  },
  storeNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  storeName: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    flexShrink: 1,
  },
  storeNameSelected: {
    color: colors.primary,
    fontWeight: typography.weight.bold,
  },
  activeBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  activeBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: typography.weight.bold,
  },
  storeMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  codePill: {
    backgroundColor: colors.gray[100],
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  codeText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
    color: colors.gray[600],
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flex: 1,
  },
  locText: {
    fontSize: 11,
    color: colors.gray[500],
  },
  storeTrailing: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 26,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uncheckedCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.gray[300],
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyText: {
    color: colors.gray[500],
    fontSize: typography.size.sm,
  },
  switchingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: spacing[4],
    marginTop: spacing[2],
    paddingVertical: 10,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  switchingText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.primary,
  },
  selectorButtonPurple: {
    backgroundColor: '#FFFFFF',
    borderWidth: 0,
  },
  selectorInnerPill: {
    borderWidth: 0,
  },
  animatedBorderShell: {
    borderRadius: 999,
    padding: 2.2,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  animatedBorderSpinner: {
    position: 'absolute',
    width: 260,
    height: 260,
  },
  selectorIconDotPurple: {
    backgroundColor: '#ECFDF5',
  },
  selectorTextPurple: {
    color: '#0F172A',
    fontWeight: '700',
  },
});
