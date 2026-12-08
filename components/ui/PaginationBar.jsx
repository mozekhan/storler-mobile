// components/ui/PaginationBar.jsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors, spacing, radius, typography } from '../../constants/tokens';

function getPageNumbers(current, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const nums = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) nums.push('ellipsis');
  for (let p = start; p <= end; p++) nums.push(p);
  if (end < totalPages - 1) nums.push('ellipsis');
  nums.push(totalPages);
  return nums;
}

export default function PaginationBar({
  page = 1,
  totalPages = 1,
  total,
  onPageChange,
  loading = false,
  style,
}) {
  const safeTotalPages = Math.max(1, Number(totalPages || 1));
  const safePage = Math.min(Math.max(1, Number(page || 1)), safeTotalPages);

  if (safeTotalPages <= 1 && (!total || total === 0)) {
    return null;
  }

  const pageNumbers = getPageNumbers(safePage, safeTotalPages);

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.meta}>
        Page {safePage} of {safeTotalPages}
        {typeof total === 'number' && total > 0 ? ` · ${total} total` : ''}
      </Text>

      <View style={styles.controls}>
        <TouchableOpacity
          onPress={() => onPageChange?.(safePage - 1)}
          disabled={loading || safePage <= 1}
          style={[styles.navBtn, (loading || safePage <= 1) && styles.disabled]}
          activeOpacity={0.75}
        >
          <ChevronLeft size={15} color={colors.gray[700]} />
          <Text style={styles.navText}>Prev</Text>
        </TouchableOpacity>

        <View style={styles.numbers}>
          {pageNumbers.map((item, idx) =>
            item === 'ellipsis' ? (
              <Text key={`el-${idx}`} style={styles.ellipsis}>
                …
              </Text>
            ) : (
              <TouchableOpacity
                key={item}
                onPress={() => onPageChange?.(item)}
                disabled={loading || item === safePage}
                style={[
                  styles.pageBtn,
                  item === safePage && styles.pageBtnActive,
                ]}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.pageText,
                    item === safePage && styles.pageTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ),
          )}
        </View>

        <TouchableOpacity
          onPress={() => onPageChange?.(safePage + 1)}
          disabled={loading || safePage >= safeTotalPages}
          style={[styles.navBtn, (loading || safePage >= safeTotalPages) && styles.disabled]}
          activeOpacity={0.75}
        >
          <Text style={styles.navText}>Next</Text>
          <ChevronRight size={15} color={colors.gray[700]} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing[3],
    marginBottom: spacing[4],
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[3],
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.gray[200],
    alignItems: 'center',
    gap: spacing[2],
  },
  meta: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    fontWeight: '500',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    gap: spacing[2],
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.gray[200],
    backgroundColor: colors.gray[50],
  },
  navText: {
    fontSize: typography.size.xs,
    fontWeight: '600',
    color: colors.gray[700],
  },
  disabled: {
    opacity: 0.4,
  },
  numbers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  pageBtn: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 6,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  pageBtnActive: {
    backgroundColor: colors.primary,
  },
  pageText: {
    fontSize: typography.size.xs,
    fontWeight: '600',
    color: colors.gray[700],
  },
  pageTextActive: {
    color: colors.white,
  },
  ellipsis: {
    paddingHorizontal: 3,
    fontSize: typography.size.xs,
    color: colors.gray[400],
  },
});
