import { File, Paths } from "expo-file-system";
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./api";
import ENDPOINTS from "../constants/apiEndpoints";
// import * as FileSystem from 'expo-file-system';
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from 'expo-sharing';
import { Platform, Alert } from 'react-native';

console.log("FileSystem:", Object.keys(FileSystem));
console.log("Paths:", Paths);
console.log("File prototype:", Object.getOwnPropertyNames(File.prototype));

class ReportService {
  /**
   * Helper: Append parameter to URLSearchParams if value exists
   */
  appendParam(params, key, value) {
    if (
      value !== undefined &&
      value !== null &&
      value !== "" &&
      value !== "undefined" &&
      value !== "null"
    ) {
      params.append(key, value);
    }
  }

  /**
   * Helper: Build URLSearchParams from filters object
   */
  buildParams(filters = {}, excludeKeys = []) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (!excludeKeys.includes(key)) {
        if (Array.isArray(value)) {
          this.appendParam(params, key, value.join(","));
        } else {
          this.appendParam(params, key, value);
        }
      }
    });
    return params;
  }

  /**
   * Helper: Download file from API and save to device using new API
   */
  async downloadFile(url, fileName) {
  try {
    const token = await AsyncStorage.getItem('accessToken');
    const userStr = await AsyncStorage.getItem('user');

    let storeId = '';
    let businessId = '';
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        storeId = user.currentStoreId?._id || user.currentStoreId || user.storeId?._id || user.storeId || '';
        businessId = user.currentBusinessId?._id || user.currentBusinessId || '';
      } catch {}
    }
    try {
      const bizStr = await AsyncStorage.getItem('activeBusiness');
      if (bizStr) {
        const biz = JSON.parse(bizStr);
        if (biz?._id) businessId = biz._id;
      }
    } catch {}

    const fullUrl = `${api.defaults.baseURL}${url}`;
    const fileUri = FileSystem.documentDirectory + fileName;

    const downloadResumable = FileSystem.createDownloadResumable(
      fullUrl,
      fileUri,
      {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(businessId ? { 'X-Business-Id': String(businessId) } : {}),
          ...(storeId ? { 'X-Store-Id': String(storeId) } : {}),
        },
      },
      (progress) => {
        const pct = Math.round(
          (progress.totalBytesWritten / progress.totalBytesExpectedToWrite) * 100
        );
        console.log(`[Report download] ${pct}%`);
      }
    );

    const result = await downloadResumable.downloadAsync();
    if (!result || !result.uri) {
      throw new Error('Download did not produce a file');
    }
    return result.uri;
  } catch (error) {
    console.error('[Report download] failed:', error);
    throw new Error(`Failed to download file: ${error.message}`);
  }
}

  /**
   * Helper: Share file using expo-sharing
   */
  async shareFile(fileUri, fileName) {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          dialogTitle: `Share ${fileName}`,
          mimeType: 'application/pdf',
        });
        return true;
      } else {
        Alert.alert('Error', 'Sharing is not available on this device');
        return false;
      }
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Error', 'Failed to share file');
      return false;
    }
  }

  /**
   * Helper: Download and share a report
   */
  async downloadAndShareReport(endpoint, filters, fileNamePrefix) {
    try {
      const params = this.buildParams(filters);
      const url = `${endpoint}?${params.toString()}`;
      const fileName = `${fileNamePrefix}_${new Date().toISOString().split('T')[0]}.pdf`;
      
      // Show download progress
      Alert.alert('Downloading', 'Please wait while your report is being prepared...');
      
      // Use the FileSystem-based download (has auth headers)
      const fileUri = await this.downloadFile(url, fileName);
      
      Alert.alert('Success', 'Report downloaded successfully!');
      
      // Share the file
      await this.shareFile(fileUri, fileName);
      
      return fileUri;
    } catch (error) {
      console.error(`Download ${fileNamePrefix} error:`, error);
      Alert.alert('Error', error.message || 'Failed to download report');
      throw error;
    }
  }

  // ============================================
  // ===== SALES REPORT =====
  // ============================================

  /**
   * Get sales report with advanced filters
   */
  async getSalesReport(filters = {}) {
    try {
      const params = this.buildParams(filters);
      const response = await api.get(`${ENDPOINTS.REPORTS.SALES}?${params.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get sales report error:', error);
      throw error;
    }
  }

  /**
   * Download sales report as PDF
   */
  async downloadSalesReportPDF(filters = {}) {
    return this.downloadAndShareReport(
      ENDPOINTS.REPORTS.SALES_DOWNLOAD,
      filters,
      'sales_report'
    );
  }

  // ============================================
  // ===== INVENTORY REPORT =====
  // ============================================

  /**
   * Get inventory report with advanced filters
   */
  async getInventoryReport(filters = {}) {
    try {
      const params = this.buildParams(filters);
      const response = await api.get(`${ENDPOINTS.REPORTS.INVENTORY}?${params.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get inventory report error:', error);
      throw error;
    }
  }

  /**
   * Download inventory report as PDF
   */
  async downloadInventoryReportPDF(filters = {}) {
    return this.downloadAndShareReport(
      ENDPOINTS.REPORTS.INVENTORY_DOWNLOAD,
      filters,
      'inventory_report'
    );
  }

  // ============================================
  // ===== FINANCIAL REPORT =====
  // ============================================

  /**
   * Get financial report with advanced filters
   */
  async getFinancialReport(filters = {}) {
    try {
      const params = this.buildParams(filters);
      const response = await api.get(`${ENDPOINTS.REPORTS.FINANCIAL}?${params.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get financial report error:', error);
      throw error;
    }
  }

  /**
   * Download financial report as PDF
   */
  async downloadFinancialReportPDF(filters = {}) {
    return this.downloadAndShareReport(
      ENDPOINTS.REPORTS.FINANCIAL_DOWNLOAD,
      filters,
      'financial_report'
    );
  }

  // ============================================
  // ===== AUDIT REPORT =====
  // ============================================

  /**
   * Get audit report with advanced filters
   */
  async getAuditReport(filters = {}) {
    try {
      const params = this.buildParams(filters);
      const response = await api.get(`${ENDPOINTS.REPORTS.AUDIT}?${params.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get audit report error:', error);
      throw error;
    }
  }

  /**
   * Download audit report as PDF
   */
  async downloadAuditReportPDF(filters = {}) {
    return this.downloadAndShareReport(
      ENDPOINTS.REPORTS.AUDIT_DOWNLOAD,
      filters,
      'audit_report'
    );
  }

  // ============================================
  // ===== USER PERFORMANCE REPORT =====
  // ============================================

  /**
   * Get user performance report
   */
  async getUserPerformanceReport(filters = {}) {
    try {
      const params = this.buildParams(filters);
      const response = await api.get(`${ENDPOINTS.REPORTS.USER_PERFORMANCE}?${params.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get user performance error:', error);
      throw error;
    }
  }

  /**
   * Download user performance report as PDF
   */
  async downloadUserPerformancePDF(filters = {}) {
    return this.downloadAndShareReport(
      ENDPOINTS.REPORTS.USER_PERFORMANCE_DOWNLOAD,
      filters,
      'user_performance'
    );
  }

  // ============================================
  // ===== PRODUCT PERFORMANCE REPORT =====
  // ============================================

  /**
   * Get product performance report
   */
  async getProductPerformanceReport(filters = {}) {
    try {
      const params = this.buildParams(filters);
      const response = await api.get(`${ENDPOINTS.REPORTS.PRODUCT_PERFORMANCE}?${params.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get product performance error:', error);
      throw error;
    }
  }

  /**
   * Download product performance report as PDF
   */
  async downloadProductPerformancePDF(filters = {}) {
    return this.downloadAndShareReport(
      ENDPOINTS.REPORTS.PRODUCT_PERFORMANCE_DOWNLOAD,
      filters,
      'product_performance'
    );
  }

  // ============================================
  // ===== STORE COMPARISON REPORT =====
  // ============================================

  /**
   * Get store comparison report
   */
  async getStoreComparisonReport(filters = {}) {
    try {
      const params = this.buildParams(filters, ['storeIds']);
      if (filters.storeIds) {
        this.appendParam(params, 'storeIds', filters.storeIds.join(','));
      }
      const response = await api.get(`${ENDPOINTS.REPORTS.STORE_COMPARISON}?${params.toString()}`);
      return response.data.data;
    } catch (error) {
      console.error('Get store comparison error:', error);
      throw error;
    }
  }

  /**
   * Download store comparison report as PDF
   */
  async downloadStoreComparisonPDF(filters = {}) {
    const params = this.buildParams(filters, ['storeIds']);
    if (filters.storeIds) {
      this.appendParam(params, 'storeIds', filters.storeIds.join(','));
    }
    return this.downloadAndShareReport(
      ENDPOINTS.REPORTS.STORE_COMPARISON_DOWNLOAD,
      Object.fromEntries(params),
      'store_comparison'
    );
  }

  // ============================================
  // ===== UTILITY METHODS =====
  // ============================================

  /**
   * Get report periods for filter
   */
  getReportPeriods() {
    return [
      { label: "Today", value: "today" },
      { label: "Yesterday", value: "yesterday" },
      { label: "Last 7 Days", value: "7days" },
      { label: "Last 14 Days", value: "14days" },
      { label: "Last 30 Days", value: "30days" },
      { label: "This Month", value: "this_month" },
      { label: "Last Month", value: "last_month" },
      { label: "This Quarter", value: "this_quarter" },
      { label: "Last Quarter", value: "last_quarter" },
      { label: "This Year", value: "this_year" },
      { label: "Last Year", value: "last_year" },
      { label: "Custom Range", value: "custom" },
    ];
  }

  /**
   * Get date range from period string
   */
  getDateRangeFromPeriod(period) {
    const now = new Date();
    const start = new Date(now);
    const end = new Date(now);

    switch (period) {
      case "today":
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        break;
      case "yesterday":
        start.setDate(now.getDate() - 1);
        start.setHours(0, 0, 0, 0);
        end.setDate(now.getDate() - 1);
        end.setHours(23, 59, 59, 999);
        break;
      case "7days":
        start.setDate(now.getDate() - 7);
        start.setHours(0, 0, 0, 0);
        break;
      case "14days":
        start.setDate(now.getDate() - 14);
        start.setHours(0, 0, 0, 0);
        break;
      case "30days":
        start.setDate(now.getDate() - 30);
        start.setHours(0, 0, 0, 0);
        break;
      case "this_month":
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        break;
      case "last_month":
        start.setMonth(now.getMonth() - 1);
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        end.setMonth(now.getMonth());
        end.setDate(0);
        end.setHours(23, 59, 59, 999);
        break;
      case "this_quarter": {
        const quarterMonth = Math.floor(now.getMonth() / 3) * 3;
        start.setMonth(quarterMonth);
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        break;
      }
      case "this_year":
        start.setMonth(0);
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        break;
      case "last_year":
        start.setFullYear(now.getFullYear() - 1);
        start.setMonth(0);
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        end.setFullYear(now.getFullYear() - 1);
        end.setMonth(11);
        end.setDate(31);
        end.setHours(23, 59, 59, 999);
        break;
      default:
        start.setDate(now.getDate() - 30);
        start.setHours(0, 0, 0, 0);
    }

    const formatLocalYmd = (d) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    return {
      startDate: formatLocalYmd(start),
      endDate: formatLocalYmd(end),
    };
  }

  // ============================================================
  // CENTRAL BI ENGINE v1 (/api/v1/reports/*)
  // ============================================================
  async getBiOverview(params = {}) {
    const res = await api.get('/v1/reports/overview', { params });
    return res.data.data;
  }

  async getBiHealth(params = {}) {
    const res = await api.get('/v1/reports/business-health', { params });
    return res.data.data;
  }

  async getBiModule(path, params = {}) {
    const res = await api.get(`/v1/reports/${path}`, { params });
    return res.data.data;
  }

  async getAiInsights(params = {}) {
    const res = await api.get('/v1/reports/ai/insights', { params });
    return res.data.data;
  }

  async queryAiAssistant(question, params = {}) {
    const res = await api.post('/v1/reports/ai/query', { question, ...params });
    return res.data.data;
  }

  async exportAndShareBi(reportType, format = 'PDF', filters = {}) {
    const params = this.buildParams({ reportType, format, ...filters });
    const fileName = `storler_${reportType}_${Date.now()}.${format.toLowerCase()}`;
    const fileUri = await this.downloadFile(`/v1/reports/exports/stream?${params.toString()}`, fileName);
    const mimeMap = {
      PDF: 'application/pdf',
      XLSX: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      CSV: 'text/csv',
    };
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        dialogTitle: `Share ${fileName}`,
        mimeType: mimeMap[format.toUpperCase()] || 'application/octet-stream',
      });
    }
    return fileUri;
  }

  /**
   * Get available stores for comparison
   */
  async getAvailableStores() {
    try {
      const response = await api.get('/stores');
      return response.data.data || [];
    } catch (error) {
      console.error('Failed to fetch stores:', error);
      return [];
    }
  }

  /**
   * Get report metadata (summary stats for dashboard)
   */
  async getReportSummary() {
    try {
      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      const start = startDate.toISOString().split('T')[0];

      const [sales, inventory] = await Promise.all([
        this.getSalesReport({ startDate: start, endDate: endDate }),
        this.getInventoryReport(),
      ]);

      return {
        totalRevenue: sales?.summary?.totalRevenue || 0,
        totalTransactions: sales?.summary?.totalTransactions || 0,
        totalProducts: inventory?.summary?.totalProducts || 0,
        lowStock: inventory?.summary?.lowStock || 0,
      };
    } catch (error) {
      console.error('Failed to fetch summary:', error);
      return {
        totalRevenue: 0,
        totalTransactions: 0,
        totalProducts: 0,
        lowStock: 0,
      };
    }
  }
}

export default new ReportService();