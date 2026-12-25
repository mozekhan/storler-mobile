// components/barcode/BarcodePreview.jsx
// Reusable crisp vector Code 128 & QR preview component for Mobile.
import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { encodeCode128Bars } from '../../utils/code128Svg';
import { colors, radius } from '../../constants/tokens';

export default function BarcodePreview({
  value = '',
  type = 'CODE128',
  height = 62,
  showText = true,
  productName = '',
  priceText = '',
  sku = '',
}) {
  const encoded = useMemo(() => encodeCode128Bars(value, 8), [value]);

  if (!value) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No barcode assigned yet</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!!productName && (
        <Text style={styles.productName} numberOfLines={1}>
          {productName}
        </Text>
      )}

      {type === 'QR' ? (
        <View style={styles.qrWrap}>
          <QRCode value={`storler:p:${value}`} size={Math.max(88, height + 24)} />
        </View>
      ) : (
        <View style={styles.svgWrap}>
          <Svg
            width="100%"
            height={height}
            viewBox={`0 0 ${Math.max(1, encoded.totalModules)} ${height}`}
            preserveAspectRatio="none"
          >
            <Rect x="0" y="0" width={encoded.totalModules} height={height} fill="#FFFFFF" />
            {encoded.bars.map((b, idx) => (
              <Rect key={idx} x={b.x} y={0} width={b.w} height={height} fill="#0F172A" />
            ))}
          </Svg>
        </View>
      )}

      {showText && <Text style={styles.codeText}>{value}</Text>}

      {(!!sku || !!priceText) && (
        <View style={styles.metaRow}>
          {!!sku && <Text style={styles.skuText}>SKU: {sku}</Text>}
          {!!priceText && <Text style={styles.priceText}>{priceText}</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
    width: '100%',
  },
  productName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  svgWrap: {
    width: '100%',
    maxWidth: 280,
    backgroundColor: '#FFFFFF',
    paddingVertical: 4,
  },
  qrWrap: {
    padding: 8,
    backgroundColor: '#FFFFFF',
  },
  codeText: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: 1.2,
    fontFamily: 'monospace',
  },
  metaRow: {
    marginTop: 6,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 6,
  },
  skuText: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  priceText: { fontSize: 12, color: '#0F172A', fontWeight: '800' },
  empty: {
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.gray[50],
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: colors.gray[500] },
});
