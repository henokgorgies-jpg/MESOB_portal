import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuditService } from '../../common/services/audit.service';
import {
  IFaydaNationalIdAdapter,
  IPaymentAdapter,
  ISmsAdapter,
} from './integrations.interface';

@Injectable()
export class IntegrationsService
  implements ISmsAdapter, IFaydaNationalIdAdapter, IPaymentAdapter
{
  private readonly logger = new Logger(IntegrationsService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  private isDevSimulationAllowed(): boolean {
    return (
      this.config.get<string>('NODE_ENV') !== 'production' &&
      this.config.get<string>('ALLOW_INTEGRATION_SIMULATION') === 'true'
    );
  }

  private hasSmsConfig(): boolean {
    return Boolean(
      this.config.get<string>('SMS_PROVIDER')?.trim() &&
        this.config.get<string>('SMS_API_KEY')?.trim() &&
        this.config.get<string>('SMS_GATEWAY_URL')?.trim(),
    );
  }

  private hasFaydaConfig(): boolean {
    return Boolean(
      this.config.get<string>('FAYDA_API_URL')?.trim() &&
        this.config.get<string>('FAYDA_CLIENT_ID')?.trim() &&
        this.config.get<string>('FAYDA_API_KEY')?.trim(),
    );
  }

  private hasPaymentConfig(): boolean {
    return Boolean(
      this.config.get<string>('TELEBIRR_API_URL')?.trim() &&
        this.config.get<string>('TELEBIRR_APP_ID')?.trim() &&
        this.config.get<string>('TELEBIRR_APP_KEY')?.trim(),
    );
  }

  getAdapterStatus() {
    const devSim = this.isDevSimulationAllowed();
    return {
      nationalMesob: {
        connected: false,
        configured: false,
        mode: 'UNCONFIGURED',
        missingPrerequisites: ['NATIONAL_MESOB_API_URL', 'NATIONAL_MESOB_CLIENT_CERT'],
      },
      faydaNationalId: {
        connected: false,
        configured: this.hasFaydaConfig(),
        mode: this.hasFaydaConfig()
          ? 'CONFIGURED_TRANSPORT_PENDING'
          : devSim
          ? 'DEV_SIMULATION_ONLY'
          : 'UNCONFIGURED',
        missingPrerequisites: this.hasFaydaConfig()
          ? []
          : ['FAYDA_API_URL', 'FAYDA_CLIENT_ID', 'FAYDA_API_KEY'],
      },
      telebirr: {
        connected: false,
        configured: this.hasPaymentConfig(),
        mode: this.hasPaymentConfig()
          ? 'CONFIGURED_TRANSPORT_PENDING'
          : devSim
          ? 'DEV_SIMULATION_ONLY'
          : 'UNCONFIGURED',
        missingPrerequisites: this.hasPaymentConfig()
          ? []
          : ['TELEBIRR_API_URL', 'TELEBIRR_APP_ID', 'TELEBIRR_APP_KEY'],
      },
      cbe: {
        connected: false,
        configured: Boolean(this.config.get<string>('CBE_MERCHANT_ID')?.trim()),
        mode: 'UNCONFIGURED',
        missingPrerequisites: ['CBE_MERCHANT_ID', 'CBE_API_KEY'],
      },
      smsGateway: {
        connected: false,
        configured: this.hasSmsConfig(),
        mode: this.hasSmsConfig()
          ? 'CONFIGURED_TRANSPORT_PENDING'
          : devSim
          ? 'DEV_SIMULATION_ONLY'
          : 'UNCONFIGURED',
        missingPrerequisites: this.hasSmsConfig()
          ? []
          : ['SMS_PROVIDER', 'SMS_GATEWAY_URL', 'SMS_API_KEY'],
      },
    };
  }

  // 1. SMS Gateway Adapter (Ethio Telecom / authorized gateway)
  async sendSms(_phoneNumber: string, _message: string) {
    if (!this.hasSmsConfig()) {
      if (this.isDevSimulationAllowed()) {
        this.logger.warn('SMS provider unconfigured; explicit non-production simulation active');
        return {
          success: true,
          simulated: true,
          note: 'Simulated OTP/SMS in non-production development mode',
        };
      }
      throw new ServiceUnavailableException(
        'SMS gateway is not configured (requires SMS_PROVIDER, SMS_GATEWAY_URL, SMS_API_KEY)',
      );
    }

    throw new ServiceUnavailableException(
      'External SMS gateway HTTP transport is pending provider commercial integration',
    );
  }

  // 2. Fayda National ID Adapter
  async verifyId(_nationalId: string, _consentToken: string, userId?: string) {
    if (!this.hasFaydaConfig()) {
      if (this.isDevSimulationAllowed()) {
        this.logger.warn('Fayda adapter invoked in explicit non-production simulation mode');
        const result = {
          verified: true,
          isSimulated: true,
          note: 'Non-production simulation response only; not an authentic Fayda verification',
        };
        await this.auditService.log({
          userId: userId ?? null,
          action: 'FAYDA_VERIFY_SIMULATED',
          resource: 'integrations',
          newValues: { verified: false, isSimulated: true },
        });
        return result;
      }

      await this.auditService.log({
        userId: userId ?? null,
        action: 'FAYDA_VERIFY_UNCONFIGURED',
        resource: 'integrations',
        newValues: { configured: false },
      });
      throw new ServiceUnavailableException(
        'Fayda National ID verification gateway is not configured (requires FAYDA_API_URL, FAYDA_CLIENT_ID, FAYDA_API_KEY)',
      );
    }

    throw new ServiceUnavailableException(
      'Fayda National ID mTLS/OIDC provider client is pending government gateway authorization',
    );
  }

  // 3. Payment Gateway Adapter (Telebirr & Commercial Bank of Ethiopia)
  async initiatePayment(params: {
    referenceNumber: string;
    amount: number;
    currency: string;
    citizenPhone: string;
  }) {
    if (!this.hasPaymentConfig()) {
      if (this.isDevSimulationAllowed()) {
        this.logger.warn(
          `Initiating non-production simulated payment for ${params.referenceNumber}`,
        );
        return {
          transactionId: `SIM-TX-${Date.now()}`,
          provider: 'TELEBIRR' as const,
          status: 'SIMULATED_ONLY' as const,
          simulated: true,
        };
      }
      throw new ServiceUnavailableException(
        'Payment gateway (Telebirr/CBE) is not configured (requires TELEBIRR_API_URL, TELEBIRR_APP_ID, TELEBIRR_APP_KEY)',
      );
    }

    throw new ServiceUnavailableException(
      'External payment gateway API handshake is pending merchant credentials activation',
    );
  }

  isOfflineFallbackActive(): boolean {
    return false;
  }
}
