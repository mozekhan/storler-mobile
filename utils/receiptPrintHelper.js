// utils/receiptPrintHelper.js
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import api from '../services/api';
import { formatDateTime } from './formatDate';

export function formatAddressText(addr) {
  if (!addr) return '';
  if (typeof addr === 'string') return addr;
  if (typeof addr === 'object') {
    return [addr.street, addr.city, addr.state, addr.postalCode, addr.country]
      .filter(Boolean)
      .join(', ');
  }
  return '';
}

/**
 * Prepares receipt data for Bluetooth thermal printing from a Receipt API record.
 */
export function buildReceiptPrintPayload(receipt) {
  const r = receipt || {};
  const data = r.receiptData || {};
  const txn = (typeof r.transactionId === 'object' && r.transactionId) || {};
  const storeObj = data.store || (typeof r.storeId === 'object' && r.storeId) || {};
  const summary = data.summary || {};
  const items = Array.isArray(data.items) && data.items.length > 0
    ? data.items
    : Array.isArray(txn.items)
      ? txn.items
      : [];

  // Resolve the raw signed QR payload string (never a PNG data-URL) for thermal QR printing.
  const isRawQr = (v) =>
    typeof v === 'string' && v.trim().length > 0 && !v.trim().startsWith('data:image');
  const receiptType = String(r.type || 'SALES').toUpperCase();
  const qrMap = {
    SALES: [data.qrCodes?.salesQRData, txn.salesQRData],
    PAYMENT: [data.qrCodes?.paymentQRData, txn.paymentQRData],
    RELEASE: [data.qrCodes?.releaseQRData, txn.releaseQRData],
    INVOICE: [data.qrCodes?.invoiceQRData, txn.invoiceQRData],
    FINAL: [data.qrCodes?.invoiceQRData, txn.invoiceQRData],
  };
  const qrCandidates = [
    r.qrCode,
    data.qrCode,
    ...(qrMap[receiptType] || []),
    data.qrCodes?.salesQRData,
    data.qrCodes?.paymentQRData,
    data.qrCodes?.releaseQRData,
    data.qrCodes?.invoiceQRData,
    txn.salesQRData,
    txn.paymentQRData,
    txn.releaseQRData,
    txn.invoiceQRData,
  ];
  const rawQr = qrCandidates.find(isRawQr)?.trim() || null;

  const qrCodeImage =
    r.qrCodeImage ||
    data.qrCodeImage ||
    data.qrCodes?.salesQR ||
    data.qrCodes?.paymentQR ||
    data.qrCodes?.releaseQR ||
    data.qrCodes?.invoiceQR ||
    txn.salesQR ||
    txn.paymentQR ||
    txn.releaseQR ||
    txn.invoiceQR ||
    null;

  const businessName =
    data.business?.name ||
    data.store?.businessName ||
    r.businessId?.name ||
    txn.businessId?.name ||
    storeObj.businessName ||
    storeObj.businessId?.name ||
    '';

  // Merge live transaction item release progress into receipt items so calculations never drift
  const liveTxItems = Array.isArray(txn.items) ? txn.items : [];
  const liveByPid = new Map();
  for (const li of liveTxItems) {
    const pid = String(li?.productId?._id || li?.productId || li?._id || '');
    if (pid) liveByPid.set(pid, li);
  }

  const normalizedItems = items.map((item) => {
    const pid = String(item?.productId?._id || item?.productId || item?.id || item?._id || '');
    const live = pid ? liveByPid.get(pid) : null;
    const qty = Math.max(0, Number(item.quantity ?? item.purchasedQuantity ?? live?.quantity ?? 0));
    const snapRel = Math.max(0, Number(item.releasedQuantity ?? 0));
    const liveRel = Math.max(0, Number(live?.releasedQuantity ?? 0));
    const releasedQty = Math.min(qty, Math.max(snapRel, liveRel));
    const remainingQty = Math.max(0, qty - releasedQty);
    const unitPrice = Number(item.unitPrice ?? live?.unitPrice ?? 0);
    return {
      name: item.name || item.productName || item.productId?.name || live?.name || 'Item',
      productName: item.name || item.productName || item.productId?.name || live?.name || 'Item',
      sku: item.sku || item.productId?.sku || live?.sku || '',
      quantity: qty,
      purchasedQuantity: qty,
      releasedQuantity: releasedQty,
      remainingQuantity: remainingQty,
      isReleased: Boolean(qty > 0 && remainingQty === 0),
      unitPrice,
      totalPrice: Number(item.totalPrice ?? qty * unitPrice),
      taxAmount: Number(item.taxAmount || 0),
    };
  });

  const computedReleaseSummary = (() => {
    const totalPurchasedQty = normalizedItems.reduce((s, i) => s + Number(i.quantity || 0), 0);
    const totalReleasedQty = normalizedItems.reduce((s, i) => s + Number(i.releasedQuantity || 0), 0);
    const remainingTotalQty = Math.max(0, totalPurchasedQty - totalReleasedQty);
    const remainingTotalValue = Number(
      normalizedItems.reduce((s, i) => s + Number(i.remainingQuantity || 0) * Number(i.unitPrice || 0), 0).toFixed(2),
    );
    const isPartialRelease =
      txn.status === 'PARTIALLY_RELEASED' ||
      txn.warehouseStatus === 'PARTIAL' ||
      (totalReleasedQty > 0 && remainingTotalQty > 0);
    return {
      warehouseStatus: txn.warehouseStatus || data.releaseSummary?.warehouseStatus || (isPartialRelease ? 'PARTIAL' : 'PENDING'),
      isPartialRelease,
      releaseCount: txn.releaseCount ?? data.releaseSummary?.releaseCount ?? 0,
      totalPurchasedQty,
      totalReleasedQty,
      remainingTotalQty,
      remainingTotalValue,
    };
  })();

  const shouldListRemaining =
    computedReleaseSummary.isPartialRelease ||
    receiptType === 'RELEASE' ||
    computedReleaseSummary.totalReleasedQty > 0;

  const remainingItems = shouldListRemaining
    ? normalizedItems
        .filter((i) => Number(i.remainingQuantity || 0) > 0)
        .map((i) => ({
          name: i.name,
          productName: i.productName,
          sku: i.sku,
          quantityOrdered: i.quantity,
          quantityReleased: i.releasedQuantity,
          quantityRemaining: i.remainingQuantity,
          unitPrice: i.unitPrice,
          totalPrice: Number((i.remainingQuantity * i.unitPrice).toFixed(2)),
        }))
    : [];

  const canonical = r.canonicalReceipt || null;
  const bizAddress = formatAddressText(data.business?.address || r.businessId?.address);
  const bizPhone = data.business?.phone || r.businessId?.phone || '';
  const bizEmail = data.business?.email || r.businessId?.email || '';
  const rawStoreAddr = formatAddressText(storeObj.address || txn?.storeId?.address);
  const rawStorePhone = storeObj.phone || storeObj.contact?.phone || '';
  const rawStoreEmail = storeObj.email || storeObj.contact?.email || '';
  const resolvedFooter =
    canonical?.settings?.footerText ||
    storeObj.receiptFooter ||
    r.businessId?.settings?.receiptFooter ||
    'Thank you for your business!';

  return {
    receiptNumber: r.receiptNumber || data.receiptNumber || txn.transactionNumber || 'N/A',
    settings: canonical?.settings || data.receiptSettings || { paperSize: '80mm', showLogo: true, showQrCode: true },
    business: {
      name: canonical?.business?.name || businessName,
      logoUrl: canonical?.business?.logoUrl || r.businessId?.logoUrl || data.business?.logoUrl || '',
      address: bizAddress,
      phone: bizPhone,
      email: bizEmail,
      registrationNumber: data.business?.registrationNumber || r.businessId?.registrationNumber || '',
    },
    store: {
      name: canonical?.store?.name || storeObj.name || txn?.storeId?.name || businessName || 'Store',
      code: canonical?.store?.code || storeObj.code || txn?.storeId?.code || '',
      businessName: canonical?.business?.name || businessName,
      // Strict per-field Store -> Business fallback
      address: canonical?.store?.address || rawStoreAddr || bizAddress,
      phone: canonical?.store?.phone || rawStorePhone || bizPhone,
      email: canonical?.store?.email || rawStoreEmail || bizEmail,
      receiptFooter: resolvedFooter,
    },
    customer: {
      name: txn.customerName || data.customer?.name || '',
      phone: txn.customerPhone || data.customer?.phone || '',
    },
    transaction: {
      number: data.transaction?.number || txn.transactionNumber || r.receiptNumber || 'N/A',
      createdAt: data.transaction?.createdAt || txn.createdAt || r.createdAt || new Date(),
      status: data.transaction?.status || txn.status || 'N/A',
      paymentStatus: txn.paymentStatus || data.transaction?.paymentStatus || '',
      invoiceNumber: data.transaction?.invoiceNumber || txn.finalInvoiceNumber || '',
    },
    items: normalizedItems,
    remainingItems,
    releaseSummary: computedReleaseSummary,
    summary: {
      subtotal: Number(summary.subtotal ?? data.totals?.subtotal ?? txn.subtotal ?? 0),
      taxTotal: Number(summary.taxTotal ?? data.totals?.taxTotal ?? txn.taxTotal ?? 0),
      discountTotal: Number(summary.discountTotal ?? data.totals?.discountTotal ?? txn.discountTotal ?? 0),
      totalAmount: Number(summary.totalAmount ?? data.totals?.totalAmount ?? txn.totalAmount ?? 0),
      amountPaid: Number(summary.amountPaid ?? data.totals?.amountPaid ?? txn.amountPaid ?? 0),
      changeAmount: Number(summary.changeAmount ?? txn.changeAmount ?? 0),
      paymentMethod: summary.paymentMethod || data.payment?.method || txn.paymentMethod || '',
    },
    payment: {
      method: summary.paymentMethod || data.payment?.method || txn.paymentMethod || '',
      reference: data.payment?.reference || txn.paymentReference || '',
    },
    invoice: {
      number: data.transaction?.invoiceNumber || txn.finalInvoiceNumber || '',
    },
    staff: data.staff || {},
    qrCode: rawQr,
    qrCodeImage,
    qrCodes: data.qrCodes || {
      salesQRData: txn.salesQRData || null,
      paymentQRData: txn.paymentQRData || null,
      releaseQRData: txn.releaseQRData || null,
      invoiceQRData: txn.invoiceQRData || null,
      salesQR: txn.salesQR || null,
      paymentQR: txn.paymentQR || null,
      releaseQR: txn.releaseQR || null,
      invoiceQR: txn.invoiceQR || null,
    },
    type: receiptType,
  };
}

/**
 * Legacy signature preserved for callers passing separate transaction/receiptData args.
 */
export const prepareReceiptPrintData = (transaction, receiptData, qrCode, receiptType) =>
  buildReceiptPrintPayload({
    transactionId: transaction,
    receiptData,
    qrCode,
    type: receiptType || 'SALES',
  });

/**
 * Builds clean HTML for native OS printing (expo-print) or fallback PDF export.
 */
export function buildReceiptHtml(receipt, formatMoney = (v) => String(Number(v || 0).toFixed(2)), paperSizeOverride = null) {
  const payload = buildReceiptPrintPayload(receipt);
  const rawSize = String(paperSizeOverride || payload.settings?.paperSize || '80mm').trim();
  const paperSize = rawSize.toUpperCase() === 'A4' ? 'A4' : rawSize.toLowerCase() === '58mm' ? '58mm' : '80mm';
  const pageWidthCss = paperSize === '58mm' ? '58mm' : paperSize === '80mm' ? '80mm' : '210mm';
  const bodyMaxW = paperSize === '58mm' ? '52mm' : paperSize === '80mm' ? '74mm' : '180mm';
  const baseFontPx = paperSize === '58mm' ? '9.5px' : paperSize === '80mm' ? '11px' : '12.5px';
  const escapeHtml = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const isPartial = Boolean(payload.releaseSummary?.isPartialRelease);
  const showReleaseCols = isPartial || payload.type === 'RELEASE' || payload.releaseSummary?.totalReleasedQty > 0;

  const itemsTableRows = payload.items
    .map(
      (item) => `
      <tr class="item-row">
        <td class="col-item">
          <div class="item-name">${escapeHtml(item.name)}</div>
          ${
            showReleaseCols
              ? `<div class="rel-note" style="color:${item.remainingQuantity > 0 ? '#B45309' : '#047857'};">Rel: ${item.releasedQuantity}/${item.quantity}${item.remainingQuantity > 0 ? ` • Left: ${item.remainingQuantity}` : ''}</div>`
              : ''
          }
        </td>
        <td class="col-qty">${item.quantity}</td>
        <td class="col-price">${escapeHtml(formatMoney(item.unitPrice))}</td>
        <td class="col-total">${escapeHtml(formatMoney(item.totalPrice))}</td>
      </tr>`,
    )
    .join('');

  const itemsHtml =
    payload.items.length > 0
      ? `<table class="items-tbl">
          <thead>
            <tr>
              <th class="col-item">Item</th>
              <th class="col-qty">Qty</th>
              <th class="col-price">Price</th>
              <th class="col-total">Total</th>
            </tr>
          </thead>
          <tbody>${itemsTableRows}</tbody>
        </table>`
      : '';

  const remainingItemsHtml =
    payload.remainingItems && payload.remainingItems.length > 0
      ? `<div class="divider"></div>
         <div class="unreleased-box">
           <div class="unreleased-title">UNRELEASED / REMAINING ITEMS (${payload.releaseSummary?.remainingTotalQty || payload.remainingItems.reduce((s, x) => s + x.quantityRemaining, 0)})</div>
           ${payload.remainingItems
             .map(
               (rem) => `<div class="row sub" style="padding:3px 0;border-bottom:1px dotted #FCD34D;">
                 <span><strong>${escapeHtml(rem.name)}</strong> (${rem.quantityReleased}/${rem.quantityOrdered} rel)</span>
                 <span style="color:#B45309;font-weight:700;white-space:nowrap;">${rem.quantityRemaining} left</span>
               </div>`,
             )
             .join('')}
           <div class="meta center" style="color:#92400E;margin-top:4px;">Present this receipt to collect remaining items</div>
         </div>`
      : '';

  const qrImgSrc =
    receipt?.qrCodeImage ||
    payload.qrCodeImage ||
    (receipt?.qrCode && String(receipt.qrCode).startsWith('data:image') ? receipt.qrCode : null);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(receipt?.receiptNumber || 'Receipt')}</title>
  <style>
    @page { size: ${pageWidthCss} ${paperSize === 'A4' ? '297mm' : 'auto'}; margin: ${paperSize === 'A4' ? '12mm' : '3mm'}; }
    body { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; color: #111827; margin: 0; padding: ${paperSize === 'A4' ? '16px' : '6px'}; background: #fff; font-size: ${baseFontPx}; }
    .receipt { width: 100%; max-width: ${bodyMaxW}; margin: 0 auto; }
    .center { text-align: center; }
    .store { font-size: ${paperSize === '58mm' ? '12.5px' : paperSize === '80mm' ? '14.5px' : '18px'}; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; margin: 0; }
    .meta { font-size: ${paperSize === '58mm' ? '9px' : '10.5px'}; color: #4B5563; margin: 2px 0; }
    .title { font-size: ${paperSize === '58mm' ? '10.5px' : '12px'}; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; margin: 6px 0; }
    .divider { border-top: 1px dashed #9CA3AF; margin: 8px 0; }
    .solid { border-top: 1px solid #111827; margin: 7px 0; }
    .row { display: flex; justify-content: space-between; font-size: ${baseFontPx}; padding: 2px 0; gap: 6px; }
    .sub { color: #4B5563; font-size: 0.92em; }
    .bold { font-weight: 700; color: #111827; }
    .items-tbl { width: 100%; border-collapse: collapse; font-size: ${paperSize === '58mm' ? '9px' : '10.5px'}; }
    .items-tbl th { border-bottom: 1px solid #374151; padding: 3px 2px; font-weight: 700; text-align: left; }
    .items-tbl td { padding: 4px 2px; border-bottom: 1px dotted #E5E7EB; vertical-align: top; }
    .item-row { page-break-inside: avoid; }
    .col-item { width: 42%; word-break: break-word; }
    .col-qty { width: 12%; text-align: right; white-space: nowrap; }
    .col-price { width: 22%; text-align: right; white-space: nowrap; }
    .col-total { width: 24%; text-align: right; white-space: nowrap; font-weight: 700; }
    .item-name { font-weight: 600; color: #111827; }
    .rel-note { font-size: 0.85em; margin-top: 2px; }
    .total { font-size: ${paperSize === '58mm' ? '12px' : '14px'}; font-weight: 800; }
    .unreleased-box { background: #FFFBEB; border: 1px solid #F59E0B; border-radius: 6px; padding: 7px; page-break-inside: avoid; }
    .unreleased-title { font-size: 10.5px; font-weight: 800; color: #92400E; text-align: center; margin-bottom: 4px; letter-spacing: 0.3px; }
    .qr { text-align: center; margin: 10px 0; page-break-inside: avoid; }
    .qr img { width: ${paperSize === '58mm' ? '104px' : '128px'}; height: ${paperSize === '58mm' ? '104px' : '128px'}; }
    .footer { text-align: center; font-size: 10px; color: #4B5563; margin-top: 8px; }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="center">
      ${payload.business?.name ? `<div class="store">${escapeHtml(payload.business.name)}</div><div class="meta"><strong>Branch:</strong> ${escapeHtml(payload.store.name)}${payload.store.code ? ` (${escapeHtml(payload.store.code)})` : ''}</div>` : `<div class="store">${escapeHtml(payload.store.name)}</div>`}
      ${payload.store.address ? `<div class="meta">${escapeHtml(payload.store.address)}</div>` : ''}
      ${payload.store.phone ? `<div class="meta">Tel: ${escapeHtml(payload.store.phone)}</div>` : ''}
      ${payload.store.email ? `<div class="meta">${escapeHtml(payload.store.email)}</div>` : ''}
    </div>
    <div class="divider"></div>
    <div class="center title">${isPartial ? 'PARTIAL RELEASE RECEIPT' : `${escapeHtml(payload.type)} RECEIPT`}</div>
    ${
      isPartial
        ? `<div class="center" style="background:#FEF3C7;color:#92400E;border:1px solid #F59E0B;border-radius:6px;padding:6px 8px;font-size:10.5px;font-weight:700;margin:6px 0;">
            PARTIAL RELEASE • ${payload.releaseSummary.remainingTotalQty} item(s) remaining for pickup
          </div>`
        : ''
    }
    <div class="divider"></div>
    <div class="row"><span>Receipt #</span><span class="bold">${escapeHtml(payload.receiptNumber || '—')}</span></div>
    <div class="row"><span>Transaction #</span><span class="bold">${escapeHtml(payload.transaction.number)}</span></div>
    <div class="row"><span>Date</span><span>${escapeHtml(formatDateTime(payload.transaction.createdAt))}</span></div>
    ${payload.transaction.status ? `<div class="row"><span>Status</span><span>${escapeHtml(payload.transaction.status)}</span></div>` : ''}
    ${payload.customer?.name ? `<div class="row"><span>Customer</span><span>${escapeHtml(payload.customer.name)}</span></div>` : ''}
    ${payload.transaction.invoiceNumber ? `<div class="row"><span>Invoice #</span><span>${escapeHtml(payload.transaction.invoiceNumber)}</span></div>` : ''}
    <div class="divider"></div>
    ${itemsHtml || '<div class="meta center">No line items</div>'}
    ${remainingItemsHtml}
    <div class="divider"></div>
    <div class="row"><span>Subtotal</span><span>${escapeHtml(formatMoney(payload.summary.subtotal))}</span></div>
    ${payload.summary.discountTotal > 0 ? `<div class="row"><span>Discount</span><span>-${escapeHtml(formatMoney(payload.summary.discountTotal))}</span></div>` : ''}
    ${payload.summary.taxTotal > 0 ? `<div class="row"><span>Tax</span><span>${escapeHtml(formatMoney(payload.summary.taxTotal))}</span></div>` : ''}
    <div class="solid"></div>
    <div class="row total"><span>TOTAL</span><span>${escapeHtml(formatMoney(payload.summary.totalAmount))}</span></div>
    ${payload.summary.amountPaid > 0 ? `<div class="row"><span>Paid</span><span>${escapeHtml(formatMoney(payload.summary.amountPaid))}</span></div>` : ''}
    ${payload.summary.changeAmount > 0 ? `<div class="row"><span>Change</span><span>${escapeHtml(formatMoney(payload.summary.changeAmount))}</span></div>` : ''}
    ${payload.summary.paymentMethod ? `<div class="row"><span>Method</span><span>${escapeHtml(payload.summary.paymentMethod)}</span></div>` : ''}
    ${qrImgSrc ? `<div class="divider"></div><div class="qr"><img src="${qrImgSrc}" alt="QR Code" /><div class="meta">Scan for verification</div></div>` : ''}
    <div class="divider"></div>
    <div class="footer">${escapeHtml(payload.store.receiptFooter)}</div>
  </div>
</body>
</html>`;
}

/**
 * Generates or downloads a real branded PDF file for the receipt and returns its local file URI.
 */
export async function generateReceiptPdfFile(receipt, formatMoney, paperSizeOverride = null) {
  const safeName = String(
    receipt?.receiptNumber ||
      receipt?.transactionId?.transactionNumber ||
      receipt?._id ||
      `receipt_${Date.now()}`,
  ).replace(/[^a-zA-Z0-9_-]/g, '_');

  let resolvedSize = paperSizeOverride || receipt?.canonicalReceipt?.settings?.paperSize || null;
  if (!resolvedSize) {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      resolvedSize = (await AsyncStorage.getItem('printer_paper_size')) || '80mm';
    } catch {
      resolvedSize = '80mm';
    }
  }
  const normalizedSize =
    String(resolvedSize).toUpperCase() === 'A4'
      ? 'A4'
      : String(resolvedSize).toLowerCase() === '58mm'
        ? '58mm'
        : '80mm';

  const filename = `${safeName}-${normalizedSize}.pdf`;
  const targetUri = `${FileSystem.cacheDirectory}${filename}`;

  const payload = buildReceiptPrintPayload(receipt);
  const html = buildReceiptHtml(receipt, formatMoney, normalizedSize);

  // Exact PDF page dimensions in points (72pt = 1in): 58mm=164pt, 80mm=227pt, A4=595x842pt
  const itemCount = (payload.items || []).length;
  const remCount = (payload.remainingItems || []).length;
  const printOpts =
    normalizedSize === 'A4'
      ? { html, width: 595, height: 842 }
      : {
          html,
          width: normalizedSize === '58mm' ? 164 : 227,
          height: Math.max(320, 290 + itemCount * 28 + remCount * 20 + (payload.qrCodeImage ? 120 : 0)),
        };

  const { uri } = await Print.printToFileAsync(printOpts);

  try {
    await FileSystem.deleteAsync(targetUri, { idempotent: true });
    await FileSystem.copyAsync({ from: uri, to: targetUri });
    return { uri: targetUri, filename };
  } catch {
    return { uri, filename };
  }
}

/**
 * Exports the receipt as a PDF file and opens the native Save/Share dialog.
 */
export async function downloadReceiptPdfFile(receipt, formatMoney) {
  const { uri, filename } = await generateReceiptPdfFile(receipt, formatMoney);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Save ${filename}`,
      UTI: 'com.adobe.pdf',
    });
  } else {
    Alert.alert('PDF Saved', `Receipt PDF saved to:\n${uri}`);
  }

  return uri;
}

/**
 * Shares the receipt strictly as a PDF file (never raw text).
 */
export async function shareReceiptAsPdf(receipt, formatMoney) {
  const { uri, filename } = await generateReceiptPdfFile(receipt, formatMoney);
  if (!(await Sharing.isAvailableAsync())) {
    Alert.alert('Sharing Unavailable', `Receipt PDF saved to:\n${uri}`);
    return uri;
  }
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: `Share ${filename}`,
    UTI: 'com.adobe.pdf',
  });
  return uri;
}

/**
 * Captures a ViewShot ref of the rendered receipt card and shares it as a PNG image.
 * Falls back to PDF if ViewShot ref is not available (never raw text).
 */
export async function shareReceiptAsImage(viewShotRef, receipt, formatMoney) {
  if (!viewShotRef?.current?.capture) {
    return shareReceiptAsPdf(receipt, formatMoney);
  }
  const safeName = String(
    receipt?.receiptNumber ||
      receipt?.transactionId?.transactionNumber ||
      receipt?._id ||
      `receipt_${Date.now()}`,
  ).replace(/[^a-zA-Z0-9_-]/g, '_');

  const capturedUri = await viewShotRef.current.capture();
  const targetUri = `${FileSystem.cacheDirectory}${safeName}.png`;
  let shareUri = capturedUri;
  try {
    await FileSystem.deleteAsync(targetUri, { idempotent: true });
    await FileSystem.copyAsync({ from: capturedUri, to: targetUri });
    shareUri = targetUri;
  } catch {}

  if (!(await Sharing.isAvailableAsync())) {
    Alert.alert('Image Saved', `Receipt image saved to:\n${shareUri}`);
    return shareUri;
  }
  await Sharing.shareAsync(shareUri, {
    mimeType: 'image/png',
    dialogTitle: `Share ${safeName}.png`,
    UTI: 'public.png',
  });
  return shareUri;
}

/**
 * Prompts the user to share the receipt as either a PDF document or a PNG Image (never raw text).
 */
export function promptShareReceiptFormat({
  receipt,
  viewShotRef,
  formatMoney,
  onStart,
  onEnd,
}) {
  const run = async (fn) => {
    try {
      onStart?.();
      await fn();
    } catch (err) {
      if (!/cancel/i.test(err?.message || '')) {
        Alert.alert('Share Error', err?.message || 'Failed to share receipt');
      }
    } finally {
      onEnd?.();
    }
  };

  const buttons = [
    {
      text: 'Share as PDF',
      onPress: () => run(() => shareReceiptAsPdf(receipt, formatMoney)),
    },
  ];

  if (viewShotRef?.current?.capture) {
    buttons.push({
      text: 'Share as Image (PNG)',
      onPress: () => run(() => shareReceiptAsImage(viewShotRef, receipt, formatMoney)),
    });
  }

  buttons.push({ text: 'Cancel', style: 'cancel' });

  Alert.alert(
    'Share Receipt',
    'Choose how you would like to share this receipt:',
    buttons,
    { cancelable: true },
  );
}
