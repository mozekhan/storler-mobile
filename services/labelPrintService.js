// services/labelPrintService.js
// Dedicated Product Barcode Label Printing Service (strictly separate from receipt printing).
// Supports: PDF label sheets & continuous label PDFs (Expo Print / Share), plus TSPL & ESC/POS command builders.
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import BarcodeService from './barcodeService';

export const LABEL_SIZE_OPTIONS = [
  { key: '40x30', label: '40×30mm', sub: 'Compact' },
  { key: '50x30', label: '50×30mm', sub: 'Standard' },
  { key: '50x40', label: '50×40mm', sub: 'Medium' },
  { key: '60x40', label: '60×40mm', sub: 'Large' },
  { key: 'A4_SHEET', label: 'A4 Sheet', sub: '24/page' },
];

/**
 * Generates a TSPL command payload for dedicated TSPL thermal label printers (e.g. Xprinter, TSC, Rongta).
 */
export function buildTsplLabelCommand({
  productName,
  barcode,
  sku,
  priceText = '',
  widthMm = 50,
  heightMm = 30,
  copies = 1,
}) {
  const safeName = String(productName || '').replace(/"/g, "'").slice(0, 28);
  const safeCode = String(barcode || '').replace(/"/g, '');
  const safeSku = String(sku || '').replace(/"/g, '').slice(0, 18);
  const safePrice = String(priceText || '').replace(/"/g, '').slice(0, 18);

  return [
    `SIZE ${widthMm} mm, ${heightMm} mm`,
    'GAP 2 mm, 0 mm',
    'DIRECTION 1',
    'CLS',
    `TEXT 16,12,"2",0,1,1,"${safeName}"`,
    `BARCODE 16,44,"128",70,1,0,2,2,"${safeCode}"`,
    `TEXT 16,148,"1",0,1,1,"SKU: ${safeSku}  ${safePrice}"`,
    `PRINT ${Math.max(1, parseInt(copies, 10) || 1)},1`,
    '',
  ].join('\r\n');
}

const LabelPrintService = {
  async saveAndPrintLabelsPdf({
    items,
    labelSize = '50x30',
    barcodeType = 'CODE128',
    fields = {},
    storeId = null,
    action = 'print', // 'print' | 'share'
  }) {
    const { base64, totalLabels } = await BarcodeService.fetchLabelsPdfBase64({
      items,
      labelSize,
      barcodeType,
      fields,
      storeId,
    });

    const filename = `storler-labels-${labelSize.toLowerCase()}-${Date.now()}.pdf`;
    const fileUri = `${FileSystem.cacheDirectory}${filename}`;
    await FileSystem.writeAsStringAsync(fileUri, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    if (action === 'share') {
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/pdf',
          dialogTitle: `Share Barcode Labels (${totalLabels})`,
          UTI: 'com.adobe.pdf',
        });
      }
      return { fileUri, totalLabels };
    }

    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      await Print.printAsync({ uri: fileUri });
    } else {
      await Sharing.shareAsync(fileUri, { mimeType: 'application/pdf' });
    }

    return { fileUri, totalLabels };
  },
};

export default LabelPrintService;
