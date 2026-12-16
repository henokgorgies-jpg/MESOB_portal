// =============================================================
// Wolkite MESOB Portal — Authorized External Integration Adapters
// =============================================================

export interface ISmsAdapter {
  sendSms(phoneNumber: string, message: string): Promise<{ success: boolean; messageId?: string; simulated: boolean }>;
}

export interface IFaydaNationalIdAdapter {
  verifyId(nationalId: string, consentToken: string): Promise<{
    verified: boolean;
    fullName?: string;
    dateOfBirth?: string;
    isSimulated: boolean;
    note: string;
  }>;
}

export interface IPaymentAdapter {
  initiatePayment(params: {
    referenceNumber: string;
    amount: number;
    currency: string;
    citizenPhone: string;
  }): Promise<{
    paymentUrl?: string;
    transactionId: string;
    provider: 'TELEBIRR' | 'CBE_BIRR' | 'OFFLINE_RECEIPT';
    status: 'PENDING' | 'MANUAL_VERIFICATION_REQUIRED' | 'SIMULATED_ONLY';
    simulated?: boolean;
  }>;
}
