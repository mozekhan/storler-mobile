// components/BusinessSwitcher.jsx
import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from 'react-native';
import { Building2, Check, X } from 'lucide-react-native';
import { useBusiness } from '../hooks/useBusiness';
import { colors, spacing, typography, radius, shadows } from '../constants/tokens';

export default function BusinessSwitcher({ visible, onClose }) {
  const { businesses, activeBusiness, switchBusiness } = useBusiness();
  const [switching, setSwitching] = useState(null);

  const handleSwitch = async (businessId) => {
    if (String(businessId) === String(activeBusiness?._id)) {
      onClose();
      return;
    }
    setSwitching(businessId);
    try {
      await switchBusiness(businessId);
      onClose();
    } finally {
      setSwitching(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Switch Business</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <X size={22} color={colors.gray[500]} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={businesses}
            keyExtractor={(b) => b._id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => {
              const isActive = String(item._id) === String(activeBusiness?._id);
              const isSwitching = switching === item._id;
              return (
                <TouchableOpacity
                  onPress={() => handleSwitch(item._id)}
                  disabled={isSwitching}
                  style={[styles.item, isActive && styles.itemActive]}
                >
                  <View style={styles.itemIcon}>
                    <Building2 size={20} color={isActive ? colors.primary : colors.gray[500]} />
                  </View>
                  <View style={styles.itemBody}>
                    <Text style={styles.itemTitle}>{item.name}</Text>
                    <Text style={styles.itemSubtitle}>{item.role}</Text>
                  </View>
                  {isActive && <Check size={20} color={colors.primary} />}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <Text style={styles.empty}>No businesses yet</Text>
            }
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '70%',
    ...shadows.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[5],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  list: { padding: spacing[3] },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    borderRadius: radius.md,
    marginBottom: spacing[2],
  },
  itemActive: {
    backgroundColor: colors.primarySoft,
  },
  itemIcon: {
    width: 40, height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  itemBody: { flex: 1 },
  itemTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  itemSubtitle: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
    marginTop: 2,
  },
  empty: {
    textAlign: 'center',
    color: colors.gray[500],
    paddingVertical: spacing[8],
  },
});