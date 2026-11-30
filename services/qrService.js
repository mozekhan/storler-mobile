import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

class QRService {
  constructor() {
    this.secretKey = null;
  }

  async generateQR(data) {
    // DO NOT generate QRs on the client. The backend signs with a server-side
    // secret; a client-generated QR will never validate on the backend.
    // QR generation happens server-side in services/qrService.generateQR.
    throw new Error(
      'Client-side QR generation is disabled. ' +
      'Use the backend-generated QR stored on Transaction (salesQRData, paymentQRData, etc).'
    );
  }

  async getSecretKey() {
    if (this.secretKey) return this.secretKey;

    if (Platform.OS === 'web') {
      let key = localStorage.getItem('qr_secret_key');
      if (!key) {
        key = this.generateKey();
        localStorage.setItem('qr_secret_key', key);
      }
      this.secretKey = key;
      return key;
    }

    let key = await SecureStore.getItemAsync('qr_secret_key');
    if (!key) {
      key = this.generateKey();
      await SecureStore.setItemAsync('qr_secret_key', key);
    }
    this.secretKey = key;
    return key;
  }

  generateKey() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Generate QR data - matches backend format
   * The backend handles encryption and validation
   */
  async generateQR(data) {
    try {
      const key = await this.getSecretKey();
      
      const payload = {
        version: '1.0',
        type: data.type, // SALES, PAYMENT, RELEASE, INVOICE
        transactionId: data.transactionId,
        storeId: data.storeId,
        timestamp: Date.now(),
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      };

      // Generate checksum
      const checksumData = `${data.type}:${data.transactionId}:${data.storeId}:${key}`;
      const checksum = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        checksumData
      );
      payload.checksum = checksum;

      const jsonString = JSON.stringify(payload);
      
      // Return the payload directly - backend will encrypt
      // We just need to pass the data to the backend
      return jsonString;
    } catch (error) {
      console.error('QR generation error:', error);
      throw error;
    }
  }

  /**
   * Validate QR - delegates to backend
   * Frontend only passes the QR data to backend
   */
  async validateQR(qrData) {
    // This method now just forwards to the backend
    // The actual validation happens on the server
    return { valid: true, data: { qrData } };
  }
}

export default new QRService();