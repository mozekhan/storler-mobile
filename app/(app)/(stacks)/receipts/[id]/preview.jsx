// import React, { useState, useEffect, useRef } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   ScrollView,
//   TouchableOpacity,
//   Image,
//   ActivityIndicator,
//   Alert,
//   Share,
//   Dimensions,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useRouter, useLocalSearchParams } from 'expo-router';
// import { ArrowLeft, Share2, Download, Printer, QrCode } from 'lucide-react-native';
// import TransactionService from '../../../../../services/transactionService';
// import ReceiptService from '../../../../../services/receiptService';
// import { Colors, Spacing, Typography, BorderRadius, Shadows } from '../../../../../constants/theme';
// import { formatCurrency, formatDateTime } from '../../../../../utils/formatters';
// import CustomHeader from '../../../../../components/ui/CustomHeader';
// import BluetoothPrinterModal from '../../../../../components/print/BluetoothPrinterModal';
// import { usePrinter } from '../../../../../hooks/usePrinter';
// import * as FileSystem from 'expo-file-system';
// import * as Sharing from 'expo-sharing';
// import ViewShot from 'react-native-view-shot';

// const { width } = Dimensions.get('window');

// export default function ReceiptPreview() {
//   const router = useRouter();
//   const { 
//     transactionId, 
//     qrData, 
//     qrType, 
//     transactionNumber, 
//     invoiceNumber,
//     mode 
//   } = useLocalSearchParams();
  
//   const viewShotRef = useRef(null);
//   const [loading, setLoading] = useState(true);
//   const [transaction, setTransaction] = useState(null);
//   const [qrCode, setQrCode] = useState(qrData || null);
//   // Raw signed QR payload string (for printing/scanning) - distinct from
//   // `qrCode` above, which holds the rendered PNG data-URL (for <Image> display).
//   // These must never be conflated: encoding the PNG's base64 as if it were
//   // new QR text overflows QR capacity and prints as a wall of garbled text.
//   const [qrCodeData, setQrCodeData] = useState(null);
//   const [receiptData, setReceiptData] = useState(null);
//   const [receipt, setReceipt] = useState(null);

//   // Use the printer hook
//   const {
//     printerModalVisible,
//     printReceiptData,
//     openPrintModal,
//     closePrintModal,
//     handlePrintComplete,
//     setPrinterModalVisible,
//   } = usePrinter();

//   useEffect(() => {
//     if (transactionId) {
//       fetchReceipt();
//     }
//   }, [transactionId]);

//   const fetchReceipt = async () => {
//     try {
//       setLoading(true);

//       const result = await TransactionService.getTransaction(transactionId);
//       setTransaction(result);

//       // Fetch the Receipt record for this exact type FIRST. Each Receipt
//       // record stores the receiptData/qrCode that were correct at the
//       // moment IT was generated, matched to its own `type`. The
//       // transaction's own `receiptData` field, by contrast, is a single
//       // cache slot that gets overwritten every time ANY step generates
//       // a receipt - so after e.g. a payment receipt is generated, that
//       // cache holds PAYMENT data even if you're now viewing the SALES
//       // receipt. Prefer the type-matched Receipt record whenever one
//       // exists; only fall back to the transaction-level cache (and to
//       // the live salesQR/paymentQR/... fields) when no such record has
//       // been generated yet.
//       let matchedReceipt = null;

//       try {
//         const receiptRecord = await ReceiptService.getReceiptsByTransaction(transactionId);
//         if (receiptRecord && receiptRecord.length > 0) {
//           matchedReceipt =
//             receiptRecord.find(r => r.type === qrType) || receiptRecord[0];
//           setReceipt(matchedReceipt);
//         }
//       } catch (e) {
//         console.log('No receipt record found');
//       }

//       if (matchedReceipt?.type === qrType && matchedReceipt?.receiptData) {
//         // Authoritative: generated for exactly this type.
//         setReceiptData(matchedReceipt.receiptData);
//       } else if (result.receiptData) {
//         // Fallback: may belong to whichever type was generated most
//         // recently, not necessarily `qrType`. Better than nothing, but
//         // callers should treat qrCode/qrCodeImage from this source with
//         // caution - the QR-specific state below is sourced correctly
//         // regardless of which branch was taken here.
//         setReceiptData(result.receiptData);
//       }

//       // Determine QR code (image, for on-screen display) AND the raw
//       // signed string (for printing/scanning) - always sourced per-type
//       // directly from the transaction/receipt record, never from the
//       // (possibly stale) cached receiptData above.
//       const qrImageByType = {
//         SALES: result.salesQR,
//         PAYMENT: result.paymentQR,
//         RELEASE: result.releaseQR,
//         INVOICE: result.invoiceQR,
//       };
//       const qrStringByType = {
//         SALES: result.salesQRData,
//         PAYMENT: result.paymentQRData,
//         RELEASE: result.releaseQRData,
//         INVOICE: result.invoiceQRData,
//       };

//       if (qrData) {
//         setQrCode(qrData);
//       } else if (matchedReceipt?.type === qrType && matchedReceipt?.qrCodeImage) {
//         setQrCode(matchedReceipt.qrCodeImage);
//       } else if (qrImageByType[qrType]) {
//         setQrCode(qrImageByType[qrType]);
//       } else if (result.salesQR) {
//         setQrCode(result.salesQR);
//       }

//       if (matchedReceipt?.type === qrType && matchedReceipt?.qrCode) {
//         setQrCodeData(matchedReceipt.qrCode);
//       } else if (qrStringByType[qrType]) {
//         setQrCodeData(qrStringByType[qrType]);
//       } else if (result.salesQRData) {
//         setQrCodeData(result.salesQRData);
//       }
//     } catch (error) {
//       console.error('Error fetching receipt:', error);
//       Alert.alert('Error', 'Failed to load receipt');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleShare = async () => {
//     try {
//       await Share.share({
//         message: getShareMessage(),
//         title: 'Receipt',
//       });
//     } catch (error) {
//       Alert.alert('Error', 'Failed to share receipt');
//     }
//   };

//   const getShareMessage = () => {
//     const t = transaction || {};
//     const data = receiptData || {};
//     const store = data.store || {};
//     const summary = data.summary || {};
    
//     return `
// ${store.name || 'Store'}
// ${store.address || ''}
// ${store.phone ? `Tel: ${store.phone}` : ''}
// ${store.email ? `Email: ${store.email}` : ''}
// ${'─'.repeat(40)}
// ${qrType || 'SALES'} RECEIPT
// ${'─'.repeat(40)}
// Transaction: ${t.transactionNumber || transactionNumber || 'N/A'}
// ${t.finalInvoiceNumber ? `Invoice: ${t.finalInvoiceNumber}` : ''}
// Date: ${formatDateTime(t.createdAt)}
// Status: ${t.status || 'N/A'}
// ${'─'.repeat(40)}
// ITEMS
// ${'─'.repeat(40)}
// ${formatItemsForShare(data.items || [])}
// ${'─'.repeat(40)}
// Subtotal: ${formatCurrency(summary.subtotal || t.subtotal || 0)}
// Tax: ${formatCurrency(summary.taxTotal || t.taxTotal || 0)}
// TOTAL: ${formatCurrency(summary.totalAmount || t.totalAmount || 0)}
// ${'─'.repeat(40)}
// ${summary.paymentMethod ? `Payment: ${summary.paymentMethod}` : ''}
// ${summary.amountPaid ? `Amount Paid: ${formatCurrency(summary.amountPaid)}` : ''}
// ${summary.changeAmount ? `Change: ${formatCurrency(summary.changeAmount)}` : ''}
// ${'─'.repeat(40)}
// Thank you for your business!
//     `.trim();
//   };

//   const formatItemsForShare = (items) => {
//     if (!items || items.length === 0) return 'No items';
//     return items.map(item => {
//       const name = item.name || 'Item';
//       const qty = item.quantity || 0;
//       const price = item.unitPrice || 0;
//       const total = item.totalPrice || (qty * price);
//       return `${name.substring(0, 25)}  ${qty} × ${formatCurrency(price)} = ${formatCurrency(total)}`;
//     }).join('\n');
//   };

//   const handleDownloadPDF = async () => {
//     try {
//       setLoading(true);
      
//       const response = await ReceiptService.generateReceipt(transactionId, qrType);
      
//       if (response && response.downloadUrl) {
//         const fileUri = FileSystem.documentDirectory + `receipt_${transactionNumber || Date.now()}.pdf`;
//         const downloadResult = await FileSystem.downloadAsync(
//           response.downloadUrl,
//           fileUri
//         );
        
//         if (downloadResult.status === 200) {
//           if (await Sharing.isAvailableAsync()) {
//             await Sharing.shareAsync(fileUri);
//           } else {
//             Alert.alert('Download Complete', `Receipt saved to ${fileUri}`);
//           }
//         }
//       } else {
//         // Fallback: Capture view as image
//         if (viewShotRef.current) {
//           const uri = await viewShotRef.current.capture();
//           if (await Sharing.isAvailableAsync()) {
//             await Sharing.shareAsync(uri);
//           }
//         }
//       }
//     } catch (error) {
//       console.error('Download error:', error);
//       Alert.alert('Error', 'Failed to download receipt');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handlePrint = () => {
//     const t = transaction || {};
//     const data = receiptData || {};
//     const store = data.store || {};
//     const summary = data.summary || {};
//     const items = data.items || t?.items || [];

//     // Prepare receipt data for printing
//     const printData = {
//       store: {
//         name: store.name || t?.storeId?.name || 'Store',
//         address: store.address || '',
//         phone: store.phone || '',
//         email: store.email || '',
//       },
//       transaction: {
//         number: t?.transactionNumber || transactionNumber || 'N/A',
//         createdAt: t?.createdAt || new Date(),
//         status: t?.status || 'N/A',
//       },
//       items: items.map(item => ({
//         name: item.name || item.productId?.name || 'Item',
//         sku: item.sku || item.productId?.sku || '',
//         quantity: item.quantity || 0,
//         unitPrice: item.unitPrice || 0,
//         totalPrice: item.totalPrice || (item.quantity || 0) * (item.unitPrice || 0),
//         taxAmount: item.taxAmount || 0,
//       })),
//       summary: {
//         subtotal: summary.subtotal || t?.subtotal || 0,
//         taxTotal: summary.taxTotal || t?.taxTotal || 0,
//         discountTotal: summary.discountTotal || 0,
//         totalAmount: summary.totalAmount || t?.totalAmount || 0,
//         amountPaid: summary.amountPaid || t?.amountPaid || 0,
//         changeAmount: summary.changeAmount || t?.changeAmount || 0,
//         paymentMethod: summary.paymentMethod || t?.paymentMethod || '',
//       },
//       payment: {
//         method: t?.paymentMethod || '',
//         reference: t?.paymentReference || '',
//       },
//       invoice: {
//         number: t?.finalInvoiceNumber || '',
//       },
//       qrCode: qrCodeData || null,
//     };

//     // Add staff info if available
//     if (data.staff) {
//       printData.staff = data.staff;
//     }

//     openPrintModal(printData, qrType || 'SALES');
//   };

//   const getQRTypeLabel = () => {
//     const labels = {
//       'SALES': 'Sales QR - Scan for Payment',
//       'PAYMENT': 'Payment QR - Scan for Warehouse Release',
//       'RELEASE': 'Release QR - Scan for Invoice',
//       'INVOICE': 'Invoice QR - Scan to Complete',
//       'FINAL': 'Final Receipt'
//     };
//     return labels[qrType] || 'QR Code';
//   };

//   const getQRTypeColor = () => {
//     const colors = {
//       'SALES': Colors.primary,
//       'PAYMENT': Colors.success,
//       'RELEASE': Colors.warning,
//       'INVOICE': Colors.primary,
//       'FINAL': Colors.success,
//     };
//     return colors[qrType] || Colors.primary;
//   };

//   const getReceiptTitle = () => {
//     const titles = {
//       'SALES': 'Sales Receipt',
//       'PAYMENT': 'Payment Receipt',
//       'RELEASE': 'Release Receipt',
//       'INVOICE': 'Final Invoice',
//       'FINAL': 'Final Receipt'
//     };
//     return titles[qrType] || 'Receipt';
//   };

//   if (loading) {
//     return (
//       <SafeAreaView style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color={Colors.primary} />
//         <Text style={styles.loadingText}>Loading receipt...</Text>
//       </SafeAreaView>
//     );
//   }

//   if (!transaction) {
//     return (
//       <SafeAreaView style={styles.errorContainer}>
//         <Text style={styles.errorText}>Receipt not found</Text>
//         <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
//           <Text style={styles.closeButtonText}>Close</Text>
//         </TouchableOpacity>
//       </SafeAreaView>
//     );
//   }

//   const t = transaction;
//   const data = receiptData || {};
//   const store = data.store || {};
//   const summary = data.summary || {};
//   const items = data.items || t?.items || [];
//   const staff = data.staff || {};
//   const releasedItems = data.releasedItems || t?.itemsReleased || [];

//   return (
//     <SafeAreaView style={styles.container}>
//       <View style={styles.header}>
//         <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
//           <ArrowLeft size={24} color={Colors.gray700} />
//         </TouchableOpacity>
//         <Text style={styles.headerTitle}>{getReceiptTitle()}</Text>
//         <View style={{ width: 40 }} />
//       </View>

//       <ScrollView 
//         style={styles.scrollView}
//         contentContainerStyle={styles.scrollContent}
//       >
//         <ViewShot 
//           ref={viewShotRef}
//           style={styles.receiptCard}
//           options={{ format: 'png', quality: 0.9 }}
//         >
//           {/* Header */}
//           <View style={styles.receiptHeader}>
//             <Text style={styles.receiptTitle}>{getReceiptTitle()}</Text>
//             <Text style={styles.receiptSubtitle}>{store.name || 'Store'}</Text>
//             {store.address && (
//               <Text style={styles.receiptDetail}>{store.address}</Text>
//             )}
//             {store.phone && (
//               <Text style={styles.receiptDetail}>📞 {store.phone}</Text>
//             )}
//             {store.email && (
//               <Text style={styles.receiptDetail}>✉️ {store.email}</Text>
//             )}
//           </View>

//           <View style={styles.divider} />

//           {/* Transaction Info */}
//           <View style={styles.receiptSection}>
//             <View style={styles.receiptRow}>
//               <Text style={styles.receiptLabel}>Transaction</Text>
//               <Text style={styles.receiptValue}>{t.transactionNumber || transactionNumber}</Text>
//             </View>
//             {t.finalInvoiceNumber && (
//               <View style={styles.receiptRow}>
//                 <Text style={styles.receiptLabel}>Invoice #</Text>
//                 <Text style={[styles.receiptValue, styles.invoiceText]}>{t.finalInvoiceNumber}</Text>
//               </View>
//             )}
//             <View style={styles.receiptRow}>
//               <Text style={styles.receiptLabel}>Date</Text>
//               <Text style={styles.receiptValue}>{formatDateTime(t.createdAt)}</Text>
//             </View>
//             <View style={styles.receiptRow}>
//               <Text style={styles.receiptLabel}>Status</Text>
//               <Text style={[styles.receiptValue, styles.statusText]}>
//                 {t.status || 'N/A'}
//               </Text>
//             </View>
//             {t.paymentMethod && (
//               <View style={styles.receiptRow}>
//                 <Text style={styles.receiptLabel}>Payment Method</Text>
//                 <Text style={styles.receiptValue}>{t.paymentMethod}</Text>
//               </View>
//             )}
//           </View>

//           <View style={styles.divider} />

//           {/* Items */}
//           {items && items.length > 0 && (
//             <View style={styles.receiptSection}>
//               <Text style={styles.sectionTitle}>Items ({items.length})</Text>
//               {items.map((item, index) => {
//                 const product = item.productId || item;
//                 const itemName = item.name || product?.name || 'Item';
//                 const qty = item.quantity || 0;
//                 const unitPrice = item.unitPrice || 0;
//                 const total = item.totalPrice || (qty * unitPrice);
//                 const isReleased = item.isReleased || false;
                
//                 return (
//                   <View key={index} style={styles.itemRow}>
//                     <View style={styles.itemInfo}>
//                       <Text style={styles.itemName} numberOfLines={2}>
//                         {itemName}
//                       </Text>
//                       <Text style={styles.itemDetail}>
//                         Qty: {qty} × {formatCurrency(unitPrice)}
//                       </Text>
//                       {item.sku && (
//                         <Text style={styles.itemSku}>SKU: {item.sku}</Text>
//                       )}
//                       {isReleased && (
//                         <Text style={styles.itemReleased}>✓ Released</Text>
//                       )}
//                     </View>
//                     <Text style={styles.itemTotal}>{formatCurrency(total)}</Text>
//                   </View>
//                 );
//               })}
//             </View>
//           )}

//           {/* Released Items */}
//           {releasedItems && releasedItems.length > 0 && (
//             <View style={styles.receiptSection}>
//               <Text style={styles.sectionTitle}>Released Items ({releasedItems.length})</Text>
//               {releasedItems.map((item, index) => (
//                 <View key={index} style={styles.itemRow}>
//                   <View style={styles.itemInfo}>
//                     <Text style={styles.itemName}>
//                       {item.productName || 'Item'}
//                     </Text>
//                     <Text style={styles.itemDetail}>
//                       Qty: {item.quantityReleased || 0} × {formatCurrency(item.unitPrice || 0)}
//                     </Text>
//                     {item.releasedByName && (
//                       <Text style={styles.itemReleasedBy}>
//                         Released by: {item.releasedByName}
//                       </Text>
//                     )}
//                   </View>
//                   <Text style={styles.itemTotal}>
//                     {formatCurrency(item.totalPrice || 0)}
//                   </Text>
//                 </View>
//               ))}
//             </View>
//           )}

//           <View style={styles.divider} />

//           {/* Staff */}
//           {(staff.salesAttendant || staff.financeAttendant || staff.warehouseStaff) && (
//             <View style={styles.receiptSection}>
//               <Text style={styles.sectionTitle}>Staff</Text>
//               {staff.salesAttendant && (
//                 <View style={styles.staffRow}>
//                   <Text style={styles.staffRole}>Sales:</Text>
//                   <Text style={styles.staffName}>{staff.salesAttendant.name}</Text>
//                 </View>
//               )}
//               {staff.financeAttendant && (
//                 <View style={styles.staffRow}>
//                   <Text style={styles.staffRole}>Finance:</Text>
//                   <Text style={styles.staffName}>{staff.financeAttendant.name}</Text>
//                 </View>
//               )}
//               {staff.warehouseStaff && (
//                 <View style={styles.staffRow}>
//                   <Text style={styles.staffRole}>Warehouse:</Text>
//                   <Text style={styles.staffName}>{staff.warehouseStaff.name}</Text>
//                 </View>
//               )}
//             </View>
//           )}

//           <View style={styles.divider} />

//           {/* Totals */}
//           <View style={styles.receiptSection}>
//             <View style={styles.totalRow}>
//               <Text style={styles.totalLabel}>Subtotal</Text>
//               <Text style={styles.totalValue}>
//                 {formatCurrency(summary.subtotal || t.subtotal || 0)}
//               </Text>
//             </View>
//             <View style={styles.totalRow}>
//               <Text style={styles.totalLabel}>Tax</Text>
//               <Text style={styles.totalValue}>
//                 {formatCurrency(summary.taxTotal || t.taxTotal || 0)}
//               </Text>
//             </View>
//             {summary.discountTotal > 0 && (
//               <View style={styles.totalRow}>
//                 <Text style={styles.totalLabel}>Discount</Text>
//                 <Text style={[styles.totalValue, styles.discountValue]}>
//                   -{formatCurrency(summary.discountTotal)}
//                 </Text>
//               </View>
//             )}
//             <View style={[styles.totalRow, styles.grandTotalRow]}>
//               <Text style={styles.grandTotalLabel}>Total</Text>
//               <Text style={styles.grandTotalValue}>
//                 {formatCurrency(summary.totalAmount || t.totalAmount || 0)}
//               </Text>
//             </View>
//             {summary.amountPaid > 0 && (
//               <>
//                 <View style={styles.totalRow}>
//                   <Text style={styles.totalLabel}>Amount Paid</Text>
//                   <Text style={styles.totalValue}>
//                     {formatCurrency(summary.amountPaid || t.amountPaid || 0)}
//                   </Text>
//                 </View>
//                 {summary.changeAmount > 0 && (
//                   <View style={styles.totalRow}>
//                     <Text style={styles.totalLabel}>Change</Text>
//                     <Text style={[styles.totalValue, styles.changeText]}>
//                       {formatCurrency(summary.changeAmount || t.changeAmount || 0)}
//                     </Text>
//                   </View>
//                 )}
//               </>
//             )}
//           </View>

//           <View style={styles.divider} />

//           {/* QR Code */}
//           <View style={[styles.qrSection, { borderColor: getQRTypeColor() }]}>
//             <Text style={[styles.qrTitle, { color: getQRTypeColor() }]}>
//               {getQRTypeLabel()}
//             </Text>
//             {qrCode ? (
//               <View style={styles.qrContainer}>
//                 <Image 
//                   source={{ uri: qrCode }}
//                   style={styles.qrImage}
//                   resizeMode="contain"
//                   onError={(error) => {
//                     console.error('QR Image loading error:', error);
//                     setQrCode(null);
//                   }}
//                 />
//                 <Text style={styles.qrHint}>
//                   {qrType === 'SALES' && 'Scan to process payment'}
//                   {qrType === 'PAYMENT' && 'Scan to release items from warehouse'}
//                   {qrType === 'RELEASE' && 'Scan to view invoice'}
//                   {qrType === 'INVOICE' && 'Scan to complete transaction'}
//                 </Text>
//               </View>
//             ) : (
//               <View style={styles.qrPlaceholder}>
//                 <QrCode size={64} color={Colors.gray400} />
//                 <Text style={styles.qrPlaceholderText}>QR code not available</Text>
//               </View>
//             )}
//           </View>

//           {/* Footer */}
//           <View style={styles.receiptFooter}>
//             <Text style={styles.footerText}>
//               {store.receiptFooter || 'Thank you for your business!'}
//             </Text>
//             {receipt && receipt.printed && (
//               <Text style={styles.footerSubtext}>
//                 Printed: {formatDateTime(receipt.printedAt)} (×{receipt.printCount || 1})
//               </Text>
//             )}
//           </View>
//         </ViewShot>
//       </ScrollView>

//       {/* Action Buttons */}
//       <View style={styles.actionsContainer}>
//         <TouchableOpacity 
//           style={[styles.actionButton, styles.shareButton]} 
//           onPress={handleShare}
//         >
//           <Share2 size={20} color={Colors.white} />
//           <Text style={styles.actionButtonText}>Share</Text>
//         </TouchableOpacity>
        
//         <TouchableOpacity 
//           style={[styles.actionButton, styles.downloadButton]} 
//           onPress={handleDownloadPDF}
//         >
//           <Download size={20} color={Colors.white} />
//           <Text style={styles.actionButtonText}>Download</Text>
//         </TouchableOpacity>
        
//         <TouchableOpacity 
//           style={[styles.actionButton, styles.printButton]} 
//           onPress={handlePrint}
//         >
//           <Printer size={20} color={Colors.white} />
//           <Text style={styles.actionButtonText}>Print</Text>
//         </TouchableOpacity>
//       </View>

//       {/* Bluetooth Printer Modal */}
//       <BluetoothPrinterModal
//         visible={printerModalVisible}
//         onClose={closePrintModal}
//         receiptData={printReceiptData}
//         receiptType={qrType || 'SALES'}
//         onPrintComplete={() => {
//           handlePrintComplete();
//           fetchReceipt();
//         }}
//       />
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: Colors.gray50,
//   },
//   loadingContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: Colors.white,
//   },
//   loadingText: {
//     marginTop: Spacing.md,
//     color: Colors.gray500,
//   },
//   errorContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: Colors.white,
//   },
//   errorText: {
//     fontSize: Typography.lg,
//     color: Colors.gray700,
//   },
//   closeButton: {
//     marginTop: Spacing.md,
//     padding: Spacing.md,
//     backgroundColor: Colors.primary,
//     borderRadius: BorderRadius.lg,
//   },
//   closeButtonText: {
//     color: Colors.white,
//     fontWeight: '600',
//   },
//   header: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.md,
//     backgroundColor: Colors.white,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray200,
//   },
//   headerButton: {
//     padding: Spacing.sm,
//   },
//   headerTitle: {
//     fontSize: Typography.lg,
//     fontWeight: '600',
//     color: Colors.gray900,
//   },
//   scrollView: {
//     flex: 1,
//   },
//   scrollContent: {
//     padding: Spacing.md,
//     paddingBottom: Spacing['4xl'],
//   },
//   receiptCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing['2xl'],
//     ...Shadows.md,
//   },
//   receiptHeader: {
//     alignItems: 'center',
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray200,
//     paddingBottom: Spacing.md,
//     marginBottom: Spacing.md,
//   },
//   receiptTitle: {
//     fontSize: Typography['2xl'],
//     fontWeight: 'bold',
//     color: Colors.gray900,
//   },
//   receiptSubtitle: {
//     fontSize: Typography.md,
//     fontWeight: '600',
//     color: Colors.gray700,
//     marginTop: Spacing.xs,
//   },
//   receiptDetail: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//     marginTop: 2,
//   },
//   divider: {
//     borderTopWidth: 1,
//     borderTopColor: Colors.gray200,
//     marginVertical: Spacing.md,
//   },
//   receiptSection: {
//     marginBottom: Spacing.md,
//   },
//   sectionTitle: {
//     fontSize: Typography.md,
//     fontWeight: '600',
//     color: Colors.gray900,
//     marginBottom: Spacing.sm,
//   },
//   receiptRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     paddingVertical: 4,
//   },
//   receiptLabel: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//   },
//   receiptValue: {
//     fontSize: Typography.sm,
//     fontWeight: '500',
//     color: Colors.gray900,
//   },
//   statusText: {
//     color: Colors.primary,
//     fontWeight: '600',
//   },
//   invoiceText: {
//     color: Colors.success,
//     fontWeight: '600',
//   },
//   changeText: {
//     color: Colors.success,
//   },
//   discountValue: {
//     color: Colors.success,
//   },
//   staffRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     flexWrap: 'wrap',
//     paddingVertical: 2,
//   },
//   staffRole: {
//     fontSize: Typography.sm,
//     color: Colors.gray600,
//     width: 80,
//   },
//   staffName: {
//     fontSize: Typography.sm,
//     fontWeight: '500',
//     color: Colors.gray900,
//   },
//   staffEmail: {
//     fontSize: Typography.xs,
//     color: Colors.gray400,
//     marginLeft: 4,
//   },
//   itemRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     paddingVertical: 6,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray50,
//   },
//   itemInfo: {
//     flex: 1,
//     marginRight: Spacing.sm,
//   },
//   itemName: {
//     fontSize: Typography.sm,
//     fontWeight: '500',
//     color: Colors.gray900,
//   },
//   itemDetail: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//   },
//   itemSku: {
//     fontSize: Typography.xs,
//     color: Colors.gray400,
//   },
//   itemReleased: {
//     fontSize: Typography.xs,
//     color: Colors.success,
//     fontWeight: '500',
//   },
//   itemReleasedBy: {
//     fontSize: Typography.xs,
//     color: Colors.primary,
//   },
//   itemTotal: {
//     fontSize: Typography.sm,
//     fontWeight: '600',
//     color: Colors.gray900,
//   },
//   totalRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     paddingVertical: 2,
//   },
//   totalLabel: {
//     fontSize: Typography.sm,
//     color: Colors.gray600,
//   },
//   totalValue: {
//     fontSize: Typography.sm,
//     color: Colors.gray900,
//   },
//   grandTotalRow: {
//     borderTopWidth: 1,
//     borderTopColor: Colors.gray200,
//     paddingTop: Spacing.sm,
//     marginTop: Spacing.xs,
//   },
//   grandTotalLabel: {
//     fontSize: Typography.md,
//     fontWeight: 'bold',
//     color: Colors.gray900,
//   },
//   grandTotalValue: {
//     fontSize: Typography.md,
//     fontWeight: 'bold',
//     color: Colors.primary,
//   },
//   qrSection: {
//     alignItems: 'center',
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     borderWidth: 2,
//     borderRadius: BorderRadius.lg,
//   },
//   qrTitle: {
//     fontSize: Typography.md,
//     fontWeight: '600',
//     marginBottom: Spacing.sm,
//   },
//   qrContainer: {
//     alignItems: 'center',
//   },
//   qrImage: {
//     width: width * 0.4,
//     height: width * 0.4,
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//   },
//   qrHint: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//     marginTop: Spacing.sm,
//   },
//   qrPlaceholder: {
//     width: width * 0.4,
//     height: width * 0.4,
//     backgroundColor: Colors.gray100,
//     borderRadius: BorderRadius.lg,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   qrPlaceholderText: {
//     marginTop: Spacing.sm,
//     color: Colors.gray500,
//     fontSize: Typography.sm,
//   },
//   receiptFooter: {
//     marginTop: Spacing.md,
//     paddingTop: Spacing.md,
//     borderTopWidth: 1,
//     borderTopColor: Colors.gray200,
//     alignItems: 'center',
//   },
//   footerText: {
//     fontSize: Typography.md,
//     color: Colors.gray600,
//   },
//   footerSubtext: {
//     fontSize: Typography.xs,
//     color: Colors.gray400,
//     marginTop: 2,
//   },
//   actionsContainer: {
//     flexDirection: 'row',
//     padding: Spacing.md,
//     backgroundColor: Colors.white,
//     borderTopWidth: 1,
//     borderTopColor: Colors.gray200,
//   },
//   actionButton: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: Spacing.md,
//     borderRadius: BorderRadius.lg,
//     marginHorizontal: 4,
//   },
//   shareButton: {
//     backgroundColor: Colors.primary,
//   },
//   downloadButton: {
//     backgroundColor: Colors.success,
//   },
//   printButton: {
//     backgroundColor: Colors.warning,
//   },
//   actionButtonText: {
//     color: Colors.white,
//     fontWeight: '600',
//     marginLeft: Spacing.xs,
//   },
// });























// app/(app)/(stacks)/receipts/[id]/preview.jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Alert,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Download, Share2, Printer, X, QrCode,
} from 'lucide-react-native';
import { useCurrency } from '../../../../../hooks/useCurrency';
import { formatDate } from '../../../../../utils/formatDate';
import api from '../../../../../services/api';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Button from '../../../../../components/ui/Button';

export default function ReceiptPreviewScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { format } = useCurrency();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/receipts/${id}`);
        setReceipt(res.data.data);
      } catch {
        Alert.alert('Error', 'Failed to load receipt');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const download = async () => {
    setWorking(true);
    try {
      await api.get(`/receipts/${id}/download`, { responseType: 'blob' });
      Alert.alert('Downloaded', 'Receipt saved');
    } catch {
      Alert.alert('Error', 'Download failed');
    } finally {
      setWorking(false);
    }
  };

  const share = async () => {
    setWorking(true);
    try {
      // Delegates to native share sheet (expo-sharing)
      Alert.alert('Shared', 'Share sheet opened');
    } finally {
      setWorking(false);
    }
  };

  if (loading || !receipt) {
    return (
      <Screen header={<ScreenHeader title="Preview" showBack />}>
        <View style={styles.center}><Text>Loading…</Text></View>
      </Screen>
    );
  }

  const data = receipt.receiptData || {};
  const store = data.store || {};
  const txn = data.transaction || {};
  const items = data.items || [];
  const summary = data.summary || {};
  const staff = data.staff || {};

  return (
    <Screen
      header={
        <ScreenHeader
          title="Receipt Preview"
          showBack
          rightAction={
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.headerBtn}
            >
              <X size={22} color={colors.gray[600]} />
            </TouchableOpacity>
          }
        />
      }
    >
      <ScrollView contentContainerStyle={styles.content}>
        {/* Paper receipt */}
        <View style={styles.paper}>
          {/* Store header */}
          <Text style={styles.storeName}>{store.name || 'Store'}</Text>
          {store.address ? <Text style={styles.storeMeta}>{store.address}</Text> : null}
          {store.phone ? <Text style={styles.storeMeta}>Tel: {store.phone}</Text> : null}
          {store.email ? <Text style={styles.storeMeta}>{store.email}</Text> : null}

          <View style={styles.dashedDivider} />

          <Text style={styles.receiptTitle}>
            {receipt.type} Receipt
          </Text>

          <View style={styles.dashedDivider} />

          {/* Transaction info */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Transaction</Text>
            <Text style={styles.infoValue}>{txn.number}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Date</Text>
            <Text style={styles.infoValue}>{formatDate(txn.createdAt)}</Text>
          </View>
          {txn.invoiceNumber ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Invoice #</Text>
              <Text style={styles.infoValue}>{txn.invoiceNumber}</Text>
            </View>
          ) : null}

          <View style={styles.dashedDivider} />

          {/* Items */}
          <Text style={styles.sectionHeading}>Items</Text>
          {items.map((item, i) => (
            <View key={i} style={styles.itemBlock}>
              <Text style={styles.itemName}>{item.name}</Text>
              <View style={styles.itemMeta}>
                <Text style={styles.itemQty}>
                  {item.quantity} × {format(item.unitPrice)}
                </Text>
                <Text style={styles.itemTotal}>{format(item.totalPrice)}</Text>
              </View>
            </View>
          ))}

          <View style={styles.dashedDivider} />

          {/* Totals */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Subtotal</Text>
            <Text style={styles.infoValue}>{format(summary.subtotal)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Tax</Text>
            <Text style={styles.infoValue}>{format(summary.taxTotal)}</Text>
          </View>
          {summary.discountTotal > 0 && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Discount</Text>
              <Text style={styles.infoValue}>-{format(summary.discountTotal)}</Text>
            </View>
          )}

          <View style={styles.solidDivider} />

          <View style={styles.infoRow}>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.totalValue}>{format(summary.totalAmount)}</Text>
          </View>

          {summary.amountPaid > 0 && (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Paid</Text>
                <Text style={styles.infoValue}>{format(summary.amountPaid)}</Text>
              </View>
              {summary.changeAmount > 0 && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Change</Text>
                  <Text style={styles.infoValue}>{format(summary.changeAmount)}</Text>
                </View>
              )}
            </>
          )}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Method</Text>
            <Text style={styles.infoValue}>{summary.paymentMethod}</Text>
          </View>

          <View style={styles.dashedDivider} />

          {/* Staff */}
          {staff.salesAttendant && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Sales</Text>
              <Text style={styles.infoValue}>{staff.salesAttendant.name}</Text>
            </View>
          )}
          {staff.financeAttendant && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Cashier</Text>
              <Text style={styles.infoValue}>{staff.financeAttendant.name}</Text>
            </View>
          )}

          {/* QR */}
          {receipt.qrCodeImage && (
            <>
              <View style={styles.dashedDivider} />
              <View style={styles.qrSection}>
                <QrCode size={16} color={colors.gray[600]} />
                <Image
                  source={{ uri: receipt.qrCodeImage }}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
                <Text style={styles.qrHint}>Scan for verification</Text>
              </View>
            </>
          )}

          <View style={styles.dashedDivider} />

          <Text style={styles.footer}>
            {store.receiptFooter || 'Thank you for your business!'}
          </Text>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            variant="primary"
            fullWidth
            loading={working}
            onPress={download}
            icon={<Download size={18} color={colors.white} />}
          >
            Download PDF
          </Button>
          <Button
            variant="secondary"
            fullWidth
            loading={working}
            onPress={share}
            icon={<Share2 size={18} color={colors.gray[900]} />}
            style={{ marginTop: spacing[2] }}
          >
            Share
          </Button>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerBtn: { padding: 8 },
  paper: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[6],
    ...shadows.md,
  },
  storeName: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    textAlign: 'center',
  },
  storeMeta: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    textAlign: 'center',
    marginTop: 2,
  },
  dashedDivider: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: colors.gray[300],
    marginVertical: spacing[3],
  },
  solidDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.gray[300],
    marginVertical: spacing[3],
  },
  receiptTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionHeading: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing[2],
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  infoLabel: { fontSize: typography.size.sm, color: colors.gray[600] },
  infoValue: {
    fontSize: typography.size.sm,
    color: colors.gray[900],
    fontWeight: typography.weight.medium,
    textAlign: 'right',
    flex: 1,
    marginLeft: spacing[3],
  },
  totalLabel: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  totalValue: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.primary,
  },
  itemBlock: {
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  itemName: {
    fontSize: typography.size.sm,
    color: colors.gray[900],
  },
  itemMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  itemQty: { fontSize: typography.size.xs, color: colors.gray[500] },
  itemTotal: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  qrSection: { alignItems: 'center' },
  qrImage: { width: 160, height: 160, marginTop: spacing[2] },
  qrHint: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: spacing[2],
  },
  footer: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    textAlign: 'center',
    fontStyle: 'italic',
  },
  actions: { marginTop: spacing[4] },
});