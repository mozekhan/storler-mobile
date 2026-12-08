// hooks/usePrinter.js
import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import PrinterService from '../services/printer';

export const usePrinter = () => {
  const [isPrinterConnected, setIsPrinterConnected] = useState(false);
  const [printerDevice, setPrinterDevice] = useState(null);
  const [printerModalVisible, setPrinterModalVisible] = useState(false);
  const [printReceiptData, setPrintReceiptData] = useState(null);
  const [printReceiptType, setPrintReceiptType] = useState('SALES');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const status = PrinterService.getConnectionStatus();
    setIsPrinterConnected(status.connected);
    setPrinterDevice(status.device || null);

    const unsubscribe = PrinterService.addConnectionListener?.(({ connected, device }) => {
      setIsPrinterConnected(Boolean(connected));
      setPrinterDevice(device || null);
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const checkPrinterStatus = useCallback(() => {
    const status = PrinterService.getConnectionStatus();
    setIsPrinterConnected(Boolean(status.connected));
    setPrinterDevice(status.device || null);
  }, []);

  const openPrintModal = useCallback((receiptData, receiptType = 'SALES') => {
    if (!receiptData) {
      Alert.alert('Error', 'No receipt data available to print');
      return;
    }
    setPrintReceiptData(receiptData);
    setPrintReceiptType(receiptType || 'SALES');
    setPrinterModalVisible(true);
  }, []);

  const closePrintModal = useCallback(() => {
    setPrinterModalVisible(false);
    setPrintReceiptData(null);
  }, []);

  const handlePrintComplete = useCallback(() => {
    setPrinterModalVisible(false);
    setPrintReceiptData(null);
  }, []);

  return {
    isPrinterConnected,
    printerDevice,
    printerModalVisible,
    printReceiptData,
    printReceiptType,
    loading,
    openPrintModal,
    closePrintModal,
    handlePrintComplete,
    checkPrinterStatus,
    setPrinterModalVisible,
  };
};

export default usePrinter;
