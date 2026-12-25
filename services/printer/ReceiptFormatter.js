// services/printer/ReceiptFormatter.js
/**
 * Universal ESC/POS Receipt Formatter for 58mm (32 chars) and 80mm (48 chars) thermal printers.
 *
 * IMPORTANT:
 * - Never pre-pad centered lines with spaces when `align: 'center'` is set;
 *   hardware ESC/POS alignment (`ESC a 1`) centers trimmed strings cleanly.
 * - Double-width text (`TEXT_SIZE.EMPHASIZED`) halves chars/line (16 on 58mm, 24 on 80mm),
 *   so emphasized lines are always wrapped to `Math.floor(width / 2)`.
 * - `TEXT_SIZE.DOUBLE_HEIGHT` keeps full character width (32 / 48) at 2x height,
 *   ideal for flush-aligned TOTAL lines.
 */

const PRINTER_TYPES = {
  DATECS_DPP250: 'DATECS_DPP250',
  TSC_TSPL2: 'TSC_TSPL2',
  GENERIC_ESCPOS: 'GENERIC_ESCPOS',
  UNKNOWN: 'UNKNOWN',
};

const PAPER_CONFIG = {
  '58mm': {
    widthChars: 30, // Safe for both 360-dot and 384-dot 58mm printers (zero edge wrap)
    maxItemName: 30,
    dotWidthPx: 384,
    qrModuleSize: 5,
  },
  '80mm': {
    widthChars: 46, // Safe for both 552-dot and 576-dot 80mm printers (zero edge wrap)
    maxItemName: 18,
    dotWidthPx: 576,
    qrModuleSize: 6,
  },
};

const TEXT_SIZE = {
  NORMAL: 1,
  EMPHASIZED: 2, // 2x width + 2x height (GS ! 0x11)
  LARGE: 3, // 3x width + 3x height (GS ! 0x22)
  DOUBLE_HEIGHT: 4, // 1x width + 2x height (GS ! 0x01) — preserves full line width!
};

class ReceiptFormatter {
  static instance = null;

  constructor() {
    if (ReceiptFormatter.instance) {
      return ReceiptFormatter.instance;
    }

    this.printerType = PRINTER_TYPES.UNKNOWN;
    this.paperSize = '58mm';

    ReceiptFormatter.instance = this;
  }

  static getInstance() {
    if (!ReceiptFormatter.instance) {
      ReceiptFormatter.instance = new ReceiptFormatter();
    }
    return ReceiptFormatter.instance;
  }

  // ============================================================
  // PRINTER CONFIGURATION
  // ============================================================

  detectPrinterType(deviceName = '') {
    const name = String(deviceName || '').toUpperCase();

    if (name.includes('DATECS') || name.includes('DPP-250') || name.includes('DPP250')) {
      this.printerType = PRINTER_TYPES.DATECS_DPP250;
      return this.printerType;
    }

    if (name.includes('TSC') || name.includes('TTP-')) {
      this.printerType = PRINTER_TYPES.TSC_TSPL2;
      return this.printerType;
    }

    this.printerType = PRINTER_TYPES.GENERIC_ESCPOS;
    return this.printerType;
  }

  setPrinterType(type) {
    if (Object.values(PRINTER_TYPES).includes(type)) {
      this.printerType = type;
    }
  }

  getPrinterType() {
    return this.printerType;
  }

  setPaperSize(size) {
    this.paperSize = size === '80mm' ? '80mm' : '58mm';
  }

  getPaperSize() {
    return this.paperSize;
  }

  getWidth() {
    return PAPER_CONFIG[this.paperSize]?.widthChars || 32;
  }

  getMaxItemName() {
    return PAPER_CONFIG[this.paperSize]?.maxItemName || 20;
  }

  getDotWidth() {
    return PAPER_CONFIG[this.paperSize]?.dotWidthPx || 384;
  }

  // ============================================================
  // MAIN RECEIPT FORMATTER
  // ============================================================

  formatReceipt(data = {}, type = 'SALES', deviceName = '') {
    if (this.printerType === PRINTER_TYPES.UNKNOWN) {
      this.detectPrinterType(deviceName);
    }

    const normalizedType = String(type || data?.type || 'SALES').toUpperCase();
    const nodes = [];
    const width = this.getWidth();

    this.addHeader(nodes, data, width);
    this.addTitle(nodes, normalizedType, width);
    this.addTransactionInfo(nodes, data, width);
    this.addPaymentInfo(nodes, data, normalizedType, width);
    this.addInvoiceInfo(nodes, data, normalizedType, width);
    this.addItems(nodes, data, normalizedType, width);
    this.addRemainingItems(nodes, data, width);
    this.addSummary(nodes, data, width);
    this.addStaff(nodes, data, width);
    this.addQRCode(nodes, data, normalizedType, width);
    this.addFooter(nodes, data, normalizedType, width);

    nodes.push({ type: 'feed', lines: 4 });
    nodes.push({ type: 'cut' });

    return nodes;
  }

  // ============================================================
  // HEADER — Business Name + Store as Branch, compact font sizing
  // ============================================================

  addHeader(nodes, data, width) {
    if (!data?.store && !data?.business) return;

    const businessName = this.sanitizeAscii(
      data?.business?.name || data?.store?.businessName || '',
    ).trim();
    const storeName = this.sanitizeAscii(data?.store?.name || businessName || 'STORE').trim();

    // Per-field Store -> Business fallback (never duplicate Business contact separately)
    const address = this.sanitizeAscii(
      data?.store?.address || data?.business?.address || '',
    ).trim();
    const phone = this.sanitizeAscii(
      data?.store?.phone || data?.business?.phone || '',
    ).trim();
    const email = this.sanitizeAscii(
      data?.store?.email || data?.business?.email || '',
    ).trim();

    if (businessName) {
      const bizLines = this.wrapText(businessName.toUpperCase(), width);
      for (const line of bizLines) {
        nodes.push(
          this.text(line, {
            align: 'center',
            bold: true,
            size: TEXT_SIZE.DOUBLE_HEIGHT,
          }),
        );
      }

      if (storeName && storeName.toLowerCase() !== businessName.toLowerCase()) {
        const storeLabel = data?.store?.code ? `${storeName} (${data.store.code})` : storeName;
        const branchLines = this.wrapText(storeLabel, width);
        for (const line of branchLines) {
          nodes.push(
            this.text(line, {
              align: 'center',
              bold: true,
              size: TEXT_SIZE.NORMAL,
            }),
          );
        }
      }
    } else {
      const nameLines = this.wrapText(storeName.toUpperCase(), width);
      for (const line of nameLines) {
        nodes.push(
          this.text(line, {
            align: 'center',
            bold: true,
            size: TEXT_SIZE.DOUBLE_HEIGHT,
          }),
        );
      }
    }

    if (address) {
      const addressLines = this.wrapText(address, width);
      for (const line of addressLines) {
        nodes.push(
          this.text(line, {
            align: 'center',
            size: TEXT_SIZE.NORMAL,
          }),
        );
      }
    }

    if (phone) {
      nodes.push(
        this.text(this.truncate(`Tel: ${phone}`, width), {
          align: 'center',
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }

    if (email) {
      nodes.push(
        this.text(this.truncate(email, width), {
          align: 'center',
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }

    nodes.push(this.line('solid'));
  }

  // ============================================================
  // TITLE — compact bold centered
  // ============================================================

  addTitle(nodes, type, width) {
    const titles = {
      SALES: 'SALES RECEIPT',
      PAYMENT: 'PAYMENT RECEIPT',
      RELEASE: 'RELEASE RECEIPT',
      INVOICE: 'INVOICE',
      FINAL: 'FINAL RECEIPT',
    };

    const titleText = titles[type] || 'RECEIPT';

    nodes.push(
      this.text(this.truncate(titleText, width), {
        align: 'center',
        bold: true,
        size: TEXT_SIZE.NORMAL,
      }),
    );

    nodes.push(this.line('solid'));
  }

  // ============================================================
  // TRANSACTION INFORMATION — clean left/right alignment
  // ============================================================

  addTransactionInfo(nodes, data, width) {
    if (!data?.transaction) return;

    const txnNo = this.sanitizeAscii(data.transaction.number || 'N/A');
    nodes.push(
      this.text(this.rightAlign('Receipt #:', txnNo, width), {
        align: 'left',
        size: TEXT_SIZE.NORMAL,
      }),
    );

    nodes.push(
      this.text(this.rightAlign('Date:', this.formatDate(data.transaction.createdAt), width), {
        align: 'left',
        size: TEXT_SIZE.NORMAL,
      }),
    );

    if (data.transaction.status) {
      nodes.push(
        this.text(this.rightAlign('Status:', this.sanitizeAscii(data.transaction.status), width), {
          align: 'left',
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }
  }

  // ============================================================
  // PAYMENT
  // ============================================================

  addPaymentInfo(nodes, data, type, width) {
    const method = data?.payment?.method || data?.summary?.paymentMethod;
    const reference = data?.payment?.reference;
    if (!method && !reference) return;
    if (type === 'SALES' && !method) return;

    if (method) {
      nodes.push(
        this.text(this.rightAlign('Payment:', this.sanitizeAscii(method), width), {
          align: 'left',
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }

    if (reference) {
      nodes.push(
        this.text(this.rightAlign('Ref:', this.sanitizeAscii(reference), width), {
          align: 'left',
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }
  }

  // ============================================================
  // INVOICE
  // ============================================================

  addInvoiceInfo(nodes, data, type, width) {
    const invNum = data?.invoice?.number || data?.transaction?.invoiceNumber;
    if (!invNum || !(type === 'RELEASE' || type === 'INVOICE' || type === 'FINAL')) return;

    nodes.push(
      this.text(this.rightAlign('Invoice #:', this.sanitizeAscii(invNum), width), {
        align: 'left',
        size: TEXT_SIZE.NORMAL,
      }),
    );
  }

  // ============================================================
  // ITEMS — dedicated 58mm (2-line) & 80mm (4-column) layouts
  // ============================================================

  addItems(nodes, data, type, width) {
    const displayItems =
      Array.isArray(data?.releasedItems) && data.releasedItems.length > 0
        ? data.releasedItems
        : Array.isArray(data?.items)
          ? data.items
          : [];

    if (displayItems.length === 0) return;

    nodes.push(this.line('solid'));

    // Dynamically calculate controlled column widths with guaranteed 1-char gutters
    const is80mm = width >= 44;
    const qtyW = is80mm ? 5 : 4;
    const priceW = is80mm ? 10 : 9;
    const totalW = is80mm ? 11 : 10;
    const gutter = 1;
    const itemW = is80mm ? Math.max(12, width - qtyW - priceW - totalW - gutter * 3) : width;

    if (is80mm) {
      const header =
        'Item'.padEnd(itemW) +
        ' ' +
        'Qty'.padStart(qtyW) +
        ' ' +
        'Price'.padStart(priceW) +
        ' ' +
        'Total'.padStart(totalW);

      nodes.push(
        this.text(header.slice(0, width), {
          align: 'left',
          bold: true,
          size: TEXT_SIZE.NORMAL,
        }),
      );
    } else {
      // 58mm: aligned column headers for Item / Qty / Price / Total
      const leadPad = Math.max(0, width - (qtyW + priceW + totalW + gutter * 2));
      const colHeader =
        'Item'.padEnd(leadPad).slice(0, leadPad) +
        'Qty'.padStart(qtyW) +
        ' ' +
        'Price'.padStart(priceW) +
        ' ' +
        'Total'.padStart(totalW);
      nodes.push(
        this.text(colHeader.slice(0, width), {
          align: 'left',
          bold: true,
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }

    nodes.push(this.line('dashed'));

    for (const item of displayItems) {
      const quantityNumber = Number(item?.quantity ?? item?.quantityReleased ?? 0);
      const qtyStr = String(Number.isFinite(quantityNumber) ? quantityNumber : 0);
      const name = this.sanitizeAscii(item?.name || item?.productName || 'Item');
      const unitPrice = Number(item?.unitPrice ?? 0);
      const calculatedTotal = quantityNumber * unitPrice;
      const totalPrice = Number(item?.totalPrice ?? calculatedTotal);
      const priceStr = this.formatCurrency(unitPrice);
      const totalStr = this.formatCurrency(totalPrice);

      const fitsSingleRow =
        is80mm && qtyStr.length <= qtyW && priceStr.length <= priceW && totalStr.length <= totalW;

      if (fitsSingleRow) {
        const nameLines = this.wrapText(name, itemW);
        const firstLine = (nameLines[0] || 'Item').padEnd(itemW);
        const row =
          firstLine +
          ' ' +
          qtyStr.padStart(qtyW) +
          ' ' +
          priceStr.padStart(priceW) +
          ' ' +
          totalStr.padStart(totalW);

        nodes.push(
          this.text(row.slice(0, width), {
            align: 'left',
            size: TEXT_SIZE.NORMAL,
          }),
        );

        for (let i = 1; i < nameLines.length; i++) {
          nodes.push(
            this.text(`  ${nameLines[i]}`.substring(0, width), {
              align: 'left',
              size: TEXT_SIZE.NORMAL,
            }),
          );
        }
      } else {
        // 58mm or large monetary values: Line 1+ = full wrapped item name, Line 2 = right-aligned Qty | Price | Total columns
        const nameLines = this.wrapText(name, width);
        for (const line of nameLines) {
          nodes.push(
            this.text(line, {
              align: 'left',
              size: TEXT_SIZE.NORMAL,
            }),
          );
        }
        const fitsCols = qtyStr.length <= qtyW && priceStr.length <= priceW && totalStr.length <= totalW;
        if (fitsCols) {
          const leadPad = Math.max(0, width - (qtyW + priceW + totalW + gutter * 2));
          const numRow =
            ' '.repeat(leadPad) +
            qtyStr.padStart(qtyW) +
            ' ' +
            priceStr.padStart(priceW) +
            ' ' +
            totalStr.padStart(totalW);
          nodes.push(
            this.text(numRow.slice(0, width), {
              align: 'left',
              size: TEXT_SIZE.NORMAL,
            }),
          );
        } else {
          const qtyPrice = `  ${qtyStr} x ${priceStr}`;
          nodes.push(
            this.text(this.rightAlign(qtyPrice, totalStr, width), {
              align: 'left',
              size: TEXT_SIZE.NORMAL,
            }),
          );
        }
      }

      if (type === 'RELEASE' && item?.isReleased) {
        nodes.push(
          this.text('  [Released]', {
            align: 'left',
            size: TEXT_SIZE.NORMAL,
          }),
        );
      }
    }
  }

  // ============================================================
  // REMAINING ITEMS
  // ============================================================

  addRemainingItems(nodes, data, width) {
    let remaining = Array.isArray(data?.remainingItems) ? data.remainingItems : [];
    if (remaining.length === 0 && Array.isArray(data?.items)) {
      const isPartial = Boolean(
        data?.releaseSummary?.isPartialRelease ||
          data?.transaction?.status === 'PARTIALLY_RELEASED' ||
          String(data?.type || '').toUpperCase() === 'RELEASE' ||
          data.items.some((i) => Number(i?.releasedQuantity || 0) > 0),
      );
      if (isPartial) {
        remaining = data.items
          .map((i) => {
            const ordered = Number(i?.quantity ?? i?.purchasedQuantity ?? 0);
            const rel = Number(i?.releasedQuantity ?? 0);
            const rem = Number(
              i?.remainingQuantity !== undefined ? i.remainingQuantity : Math.max(0, ordered - rel),
            );
            return {
              productName: i?.productName || i?.name || 'Item',
              sku: i?.sku || '',
              quantityOrdered: ordered,
              quantityReleased: rel,
              quantityRemaining: rem,
              unitPrice: Number(i?.unitPrice || 0),
              totalPrice: rem * Number(i?.unitPrice || 0),
            };
          })
          .filter((i) => i.quantityRemaining > 0);
      }
    }
    if (!Array.isArray(remaining) || remaining.length === 0) return;

    nodes.push(this.line('dashed'));

    nodes.push(
      this.text('UNRELEASED / REMAINING', {
        align: 'center',
        bold: true,
        size: TEXT_SIZE.DOUBLE_HEIGHT,
      }),
    );

    nodes.push(
      this.text('Items pending warehouse pickup', {
        align: 'center',
        size: TEXT_SIZE.NORMAL,
      }),
    );

    nodes.push(this.line('solid'));

    const is80mm = width >= 44;
    if (is80mm) {
      const header =
        'Item'.padEnd(18) +
        ' ' +
        'Qty'.padStart(4) +
        ' ' +
        'Price'.padStart(10) +
        ' ' +
        'Total'.padStart(11);
      nodes.push(this.text(header, { align: 'left', bold: true, size: TEXT_SIZE.NORMAL }));
    } else {
      nodes.push(
        this.text(this.rightAlign('ITEM (QTY x PRICE)', 'OWED', width), {
          align: 'left',
          bold: true,
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }

    nodes.push(this.line('dashed'));

    let remainingTotal = 0;

    for (const item of remaining) {
      const quantityRemaining = Number(item?.quantityRemaining ?? 0);
      const unitPrice = Number(item?.unitPrice ?? 0);
      const lineTotal = Number(item?.totalPrice ?? quantityRemaining * unitPrice);
      remainingTotal += Number.isFinite(lineTotal) ? lineTotal : 0;

      const name = this.sanitizeAscii(item?.productName || item?.name || 'Item');
      const qtyStr = String(Number.isFinite(quantityRemaining) ? quantityRemaining : 0);
      const priceStr = this.formatCurrency(unitPrice);
      const totalStr = this.formatCurrency(lineTotal);

      const fits80mmRow =
        is80mm && qtyStr.length <= 4 && priceStr.length <= 10 && totalStr.length <= 11;

      if (fits80mmRow) {
        const nameLines = this.wrapText(name, 18);
        const row =
          (nameLines[0] || 'Item').padEnd(18) +
          ' ' +
          qtyStr.padStart(4) +
          ' ' +
          priceStr.padStart(10) +
          ' ' +
          totalStr.padStart(11);
        nodes.push(this.text(row, { align: 'left', size: TEXT_SIZE.NORMAL }));
        for (let i = 1; i < nameLines.length; i++) {
          nodes.push(
            this.text(`  ${nameLines[i]}`.substring(0, width), {
              align: 'left',
              size: TEXT_SIZE.NORMAL,
            }),
          );
        }
      } else {
        for (const line of this.wrapText(name, width)) {
          nodes.push(this.text(line, { align: 'left', size: TEXT_SIZE.NORMAL }));
        }
        nodes.push(
          this.text(this.rightAlign(`  ${qtyStr} x ${priceStr}`, totalStr, width), {
            align: 'left',
            size: TEXT_SIZE.NORMAL,
          }),
        );
      }

      if (item?.sku) {
        nodes.push(
          this.text(this.truncate(`  SKU: ${this.sanitizeAscii(item.sku)}`, width), {
            align: 'left',
            size: TEXT_SIZE.NORMAL,
          }),
        );
      }

      if (Number.isFinite(item?.quantityOrdered)) {
        const progress = `  (${item.quantityReleased || 0} of ${item.quantityOrdered} released)`;
        nodes.push(
          this.text(this.truncate(progress, width), {
            align: 'left',
            size: TEXT_SIZE.NORMAL,
          }),
        );
      }
    }

    nodes.push(this.line('solid'));

    const remainingUnits = remaining.reduce(
      (sum, it) => sum + Math.max(0, Number(it?.quantityRemaining ?? 0)),
      0,
    );
    nodes.push(
      this.text(this.rightAlign('Unreleased Units:', `${remainingUnits} unit(s)`, width), {
        align: 'left',
        bold: true,
        size: TEXT_SIZE.NORMAL,
      }),
    );
    nodes.push(
      this.text(this.rightAlign('Pending Pickup Val:', this.formatCurrency(remainingTotal), width), {
        align: 'left',
        bold: true,
        size: TEXT_SIZE.NORMAL,
      }),
    );

    nodes.push(
      this.text('Present this receipt for pickup', {
        align: 'center',
        size: TEXT_SIZE.NORMAL,
      }),
    );
  }

  // ============================================================
  // SUMMARY — DOUBLE_HEIGHT TOTAL preserves full-width alignment
  // ============================================================

  addSummary(nodes, data, width) {
    if (!data?.summary) return;

    const summary = data.summary;
    nodes.push(this.line('dashed'));

    if (summary.subtotal !== undefined) {
      nodes.push(
        this.text(this.rightAlign('Subtotal:', this.formatCurrency(summary.subtotal), width), {
          align: 'left',
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }

    if (summary.taxTotal !== undefined && Number(summary.taxTotal) > 0) {
      nodes.push(
        this.text(this.rightAlign('Tax:', this.formatCurrency(summary.taxTotal), width), {
          align: 'left',
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }

    if (summary.discountTotal !== undefined && Number(summary.discountTotal) > 0) {
      nodes.push(
        this.text(
          this.rightAlign('Discount:', `-${this.formatCurrency(summary.discountTotal)}`, width),
          { align: 'left', size: TEXT_SIZE.NORMAL },
        ),
      );
    }

    nodes.push(this.line('solid'));

    // Bold compact TOTAL row framed by solid lines
    nodes.push(
      this.text(this.rightAlign('TOTAL:', this.formatCurrency(summary.totalAmount || 0), width), {
        align: 'left',
        bold: true,
        size: TEXT_SIZE.NORMAL,
      }),
    );

    nodes.push(this.line('dashed'));

    if (summary.amountPaid !== undefined && Number(summary.amountPaid) > 0) {
      nodes.push(
        this.text(this.rightAlign('Paid:', this.formatCurrency(summary.amountPaid), width), {
          align: 'left',
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }

    if (summary.changeAmount !== undefined && Number(summary.changeAmount) > 0) {
      nodes.push(
        this.text(this.rightAlign('Change:', this.formatCurrency(summary.changeAmount), width), {
          align: 'left',
          size: TEXT_SIZE.NORMAL,
        }),
      );
    }
  }

  // ============================================================
  // STAFF
  // ============================================================

  addStaff(nodes, data, width) {
    if (!data?.staff) return;

    const hasAny =
      data.staff.salesAttendant?.name ||
      data.staff.financeAttendant?.name ||
      data.staff.warehouseStaff?.name;
    if (!hasAny) return;

    nodes.push(this.line('dashed'));

    if (data.staff.salesAttendant?.name) {
      nodes.push(
        this.text(
          this.rightAlign('Sales:', this.sanitizeAscii(data.staff.salesAttendant.name), width),
          { align: 'left', size: TEXT_SIZE.NORMAL },
        ),
      );
    }

    if (data.staff.financeAttendant?.name) {
      nodes.push(
        this.text(
          this.rightAlign('Cashier:', this.sanitizeAscii(data.staff.financeAttendant.name), width),
          { align: 'left', size: TEXT_SIZE.NORMAL },
        ),
      );
    }

    if (data.staff.warehouseStaff?.name) {
      nodes.push(
        this.text(
          this.rightAlign('Released:', this.sanitizeAscii(data.staff.warehouseStaff.name), width),
          { align: 'left', size: TEXT_SIZE.NORMAL },
        ),
      );
    }
  }

  // ============================================================
  // QR CODE — always resolves raw signed string matching receipt type
  // ============================================================

  _resolveRawQr(data, type) {
    const isRaw = (val) =>
      typeof val === 'string' && val.trim().length > 0 && !val.trim().startsWith('data:image/');

    if (isRaw(data?.qrCode)) return data.qrCode.trim();

    const qrs = data?.qrCodes || {};
    const typeKeyMap = {
      SALES: qrs.salesQRData,
      PAYMENT: qrs.paymentQRData,
      RELEASE: qrs.releaseQRData,
      INVOICE: qrs.invoiceQRData,
      FINAL: qrs.invoiceQRData,
    };

    if (isRaw(typeKeyMap[type])) return typeKeyMap[type].trim();

    const fallbacks = [
      qrs.salesQRData,
      qrs.paymentQRData,
      qrs.releaseQRData,
      qrs.invoiceQRData,
      data?.salesQRData,
      data?.paymentQRData,
      data?.releaseQRData,
      data?.invoiceQRData,
    ];
    for (const candidate of fallbacks) {
      if (isRaw(candidate)) return candidate.trim();
    }

    return null;
  }

  addQRCode(nodes, data, type = 'SALES', width = 32) {
    const qrData = this._resolveRawQr(data, type);
    const moduleScale = PAPER_CONFIG[this.paperSize]?.qrModuleSize || (width >= 48 ? 6 : 5);

    if (qrData) {
      nodes.push(this.line('dashed'));
      nodes.push(
        this.text('SCAN QR CODE', {
          align: 'center',
          bold: true,
          size: TEXT_SIZE.NORMAL,
        }),
      );
      nodes.push({
        type: 'qr',
        content: qrData,
        align: 'center',
        errorLevel: 'M',
        moduleScale,
      });
      return;
    }

    // Fallback: if only a PNG data-URL image exists, emit it so PrinterService can printImage
    const qrs = data?.qrCodes || {};
    const qrImage =
      data?.qrCodeImage ||
      qrs.salesQR ||
      qrs.paymentQR ||
      qrs.releaseQR ||
      qrs.invoiceQR ||
      (typeof data?.qrCode === 'string' && data.qrCode.startsWith('data:image/')
        ? data.qrCode
        : null);

    if (qrImage) {
      nodes.push(this.line('dashed'));
      nodes.push(
        this.text('SCAN QR CODE', {
          align: 'center',
          bold: true,
          size: TEXT_SIZE.NORMAL,
        }),
      );
      nodes.push({
        type: 'qr',
        content: qrImage,
        align: 'center',
        errorLevel: 'M',
        moduleScale,
      });
    }
  }

  // ============================================================
  // FOOTER — hardware-centered
  // ============================================================

  addFooter(nodes, data, type, width) {
    nodes.push(this.line('solid'));

    const hasRemainingItems =
      Array.isArray(data?.remainingItems) && data.remainingItems.length > 0;

    const footerMessages = {
      SALES: ['Thank you!', 'Scan QR for payment'],
      PAYMENT: ['Payment Confirmed', 'Scan QR for warehouse release'],
      RELEASE: hasRemainingItems
        ? ['Partial Release', 'See balance owed above']
        : ['Items Released', 'Thank you!'],
      INVOICE: ['Thank you!', 'Keep this invoice for records'],
      FINAL: hasRemainingItems
        ? ['Partial Release', 'See balance owed above']
        : ['Thank you!', 'Transaction Complete'],
    };

    const messages = footerMessages[type] || ['Thank you!'];

    for (const msg of messages) {
      for (const line of this.wrapText(this.sanitizeAscii(msg), width)) {
        nodes.push(
          this.text(line, {
            align: 'center',
            size: TEXT_SIZE.NORMAL,
          }),
        );
      }
    }

    if (data?.store?.receiptFooter) {
      for (const line of this.wrapText(this.sanitizeAscii(data.store.receiptFooter), width)) {
        nodes.push(
          this.text(line, {
            align: 'center',
            size: TEXT_SIZE.NORMAL,
          }),
        );
      }
    }
  }

  // ============================================================
  // NODE HELPERS
  // ============================================================

  text(content, style = {}) {
    return {
      type: 'text',
      content: this.sanitizeAscii(content),
      style: {
        align: style.align || 'left',
        bold: Boolean(style.bold),
        underline: Boolean(style.underline),
        size: style.size || TEXT_SIZE.NORMAL,
      },
    };
  }

  line(style = 'solid') {
    return { type: 'line', style };
  }

  // ============================================================
  // TEXT UTILITIES
  // ============================================================

  sanitizeAscii(value) {
    return String(value ?? '')
      .replace(/₦/g, 'NGN ')
      .replace(/€/g, 'EUR ')
      .replace(/£/g, 'GBP ')
      .replace(/¥/g, 'JPY ')
      .replace(/₵/g, 'GHS ')
      .replace(/…/g, '...')
      .replace(/[—–]/g, '-')
      .replace(/×/g, 'x')
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\u00a0/g, ' ')
      .replace(/[^\x20-\x7e]/g, '');
  }

  truncate(value, maxLength) {
    const text = this.sanitizeAscii(value);
    if (text.length <= maxLength) return text;
    if (maxLength <= 3) return text.substring(0, Math.max(0, maxLength));
    return text.substring(0, maxLength - 3) + '...';
  }

  centerText(text, width) {
    const value = this.sanitizeAscii(text).trim();
    if (!value) return '';
    const truncated = this.truncate(value, width);
    if (truncated.length >= width) return truncated;
    const leftPad = Math.floor((width - truncated.length) / 2);
    return ' '.repeat(Math.max(0, leftPad)) + truncated;
  }

  rightAlign(label, value, width) {
    const labelText = this.sanitizeAscii(label);
    const valueText = this.sanitizeAscii(value);

    if (valueText.length >= width) {
      return valueText.substring(0, width);
    }

    const totalLength = labelText.length + valueText.length;
    if (totalLength >= width) {
      const available = Math.max(1, width - valueText.length - 1);
      const shortenedLabel = this.truncate(labelText, available);
      const spaces = Math.max(1, width - shortenedLabel.length - valueText.length);
      return (shortenedLabel + ' '.repeat(spaces) + valueText).substring(0, width);
    }

    const spaces = width - labelText.length - valueText.length;
    return labelText + ' '.repeat(spaces) + valueText;
  }

  wrapText(text, width) {
    const clean = this.sanitizeAscii(text).trim();
    if (!clean) return [''];
    const maxW = Math.max(1, width);
    const words = clean.split(/\s+/);
    const lines = [];
    let current = '';

    for (const word of words) {
      if (word.length > maxW) {
        if (current) {
          lines.push(current);
          current = '';
        }
        for (let i = 0; i < word.length; i += maxW) {
          lines.push(word.substring(i, i + maxW));
        }
        continue;
      }

      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxW) {
        current = `${current} ${word}`;
      } else {
        lines.push(current);
        current = word;
      }
    }

    if (current) lines.push(current);
    return lines.length > 0 ? lines : [''];
  }

  // ============================================================
  // CURRENCY & DATE
  // ============================================================

  formatCurrency(amount) {
    const number = Number(amount || 0);
    if (!Number.isFinite(number)) return '0.00';
    return number.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  formatDate(date) {
    if (!date) return 'N/A';
    const parsed = typeof date === 'string' ? new Date(date) : date;
    if (!(parsed instanceof Date) || Number.isNaN(parsed.getTime())) return 'N/A';
    const day = String(parsed.getDate()).padStart(2, '0');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mon = months[parsed.getMonth()];
    const yr = parsed.getFullYear();
    const hr = String(parsed.getHours()).padStart(2, '0');
    const min = String(parsed.getMinutes()).padStart(2, '0');
    return `${day} ${mon} ${yr} ${hr}:${min}`;
  }
}

export default ReceiptFormatter.getInstance();

export { PRINTER_TYPES, PAPER_CONFIG, TEXT_SIZE };
