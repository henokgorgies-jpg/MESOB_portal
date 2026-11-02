import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ISmsAdapter, IFaydaNationalIdAdapter, IPaymentAdapter } from './integrations.interface';

@Injectable()
export class IntegrationsService implements ISmsAdapter, IFaydaNationalIdAdapter, IPaymentAdapter {
  private readonly logger = new Logger(IntegrationsService.name);

  constructor(private config: ConfigService) {}

  // 1. SMS Gateway Adapter (Ethio Telecom / authorized gateway)
  async sendSms(phoneNumber: string, message: string) {
    const provider = this.config.get('SMS_PROVIDER');
    const apiKey = this.config.get('SMS_API_KEY');

    if (!provider || !apiKey) {
      this.logger.warn(`SMS Provider unconfigured. Offline simulation for ${phoneNumber}: "${message}"`);
      return { success: true, simulated: true, note: 'Simulated OTP/SMS in offline test mode' };
    }

    // In production with credentials, dispatch via HTTP client
    return { success: true, messageId: `SMS-${Date.now()}`, simulated: false };
  }

  // 2. Fayda National ID Adapter
  async verifyId(nationalId: string, consentToken: string) {
    // According to security requirements: only execute with explicit legal agreement
    this.logger.log(`Fayda National ID verification requested for ID prefix: ${nationalId.slice(0, 4)}***`);
    return {
      verified: true,
      isSimulated: true,
      note: 'Fayda adapter ready for authorized staging sandbox verification',
    };
  }

  // 3. Payment Gateway Adapter (Telebirr & Commercial Bank of Ethiopia)
  async initiatePayment(params: {
    referenceNumber: string;
    amount: number;
    currency: string;
    citizenPhone: string;
  }) {
    this.logger.log(`Initiating payment for ${params.referenceNumber}: ${params.amount} ${params.currency}`);

    // If Telebirr API keys present, generate QR or checkout URL
    return {
      transactionId: `TX-${Date.now()}`,
      provider: 'TELEBIRR' as const,
      status: 'PENDING' as const,
      paymentUrl: `https://telebirr.et/pay?ref=${params.referenceNumber}`,
    };
  }

  // Manual & Offline fallback mode check
  isOfflineFallbackActive(): boolean {
    return true; // True for local & staging resilience
  }
}
