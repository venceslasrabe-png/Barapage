import crypto from 'crypto';
import type {
  MobileMoneyProviderId,
  MobileMoneyProviderInfo,
  MobileMoneyTransaction,
  PaymentStatus,
} from '../src/shared/types.ts';

const REQUEST_TIMEOUT_MS = 15000;

interface ProviderDefinition {
  id: MobileMoneyProviderId;
  label: string;
  region: string;
  currencies: string[];
  requiredEnv: string[];
}

export const PROVIDER_DEFINITIONS: ProviderDefinition[] = [
  {
    id: 'mtn_momo',
    label: 'MTN MoMo',
    region: 'République du Congo (XAF), Cameroun, Côte d’Ivoire, Bénin',
    currencies: ['XAF', 'XOF', 'EUR'],
    requiredEnv: ['MTN_MOMO_SUBSCRIPTION_KEY', 'MTN_MOMO_API_USER', 'MTN_MOMO_API_KEY'],
  },
  {
    id: 'airtel_money',
    label: 'Airtel Money',
    region: 'République du Congo (CG / XAF), RDC, Gabon, Tchad',
    currencies: ['XAF', 'CDF', 'EUR'],
    requiredEnv: ['AIRTEL_MONEY_CLIENT_ID', 'AIRTEL_MONEY_CLIENT_SECRET'],
  },
  {
    id: 'orange_money',
    label: 'Orange Money',
    region: 'Cameroun, Côte d’Ivoire, Sénégal, Mali, Burkina Faso, RDC',
    currencies: ['XAF', 'XOF', 'EUR'],
    requiredEnv: [
      'ORANGE_MONEY_CLIENT_ID',
      'ORANGE_MONEY_CLIENT_SECRET',
      'ORANGE_MONEY_MERCHANT_KEY',
    ],
  },
  {
    id: 'wave',
    label: 'Wave',
    region: 'Sénégal, Côte d’Ivoire, Mali, Burkina Faso',
    currencies: ['XOF', 'EUR'],
    requiredEnv: ['WAVE_API_KEY'],
  },
  {
    id: 'moov_money',
    label: 'Moov Money (CinetPay)',
    region: 'Zone francophone CEMAC & UEMOA',
    currencies: ['XAF', 'XOF', 'CDF', 'EUR'],
    requiredEnv: ['CINETPAY_API_KEY', 'CINETPAY_SITE_ID'],
  },
];

export const ALLOWED_PROVIDER_IDS = new Set<MobileMoneyProviderId>(
  PROVIDER_DEFINITIONS.map((p) => p.id)
);

const ALLOWED_PROVIDER_HOSTS = new Set<string>([
  'sandbox.momodeveloper.mtn.com',
  'proxy.momoapi.mtn.com',
  'openapiuat.airtel.africa',
  'openapi.airtel.africa',
  'api.orange.com',
  'api.wave.com',
  'api-checkout.cinetpay.com',
]);

function getMissingEnv(providerId: MobileMoneyProviderId): string[] {
  const def = PROVIDER_DEFINITIONS.find((p) => p.id === providerId);
  if (!def) return ['UNKNOWN_PROVIDER'];
  return def.requiredEnv.filter((key) => !process.env[key]?.trim());
}

function getValidatedBaseUrl(envName: string, fallbackUrl: string): string {
  const raw = process.env[envName]?.trim() || fallbackUrl;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`URL invalide configurée pour ${envName}.`);
  }
  if (parsed.protocol !== 'https:' || !ALLOWED_PROVIDER_HOSTS.has(parsed.hostname)) {
    throw new Error(`Hôte non autorisé pour ${envName}. Utilisez l’endpoint officiel HTTPS.`);
  }
  return parsed.origin;
}

function isSafeHttpsUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function normalizeMsisdn(phone: string): string {
  return String(phone || '').replace(/[^\d]/g, '').replace(/^00/, '');
}

export function getAppBaseUrl(): string {
  const raw = process.env.APP_URL?.trim();
  if (raw && raw.startsWith('http')) {
    return raw.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

export function getProvidersStatus(): MobileMoneyProviderInfo[] {
  return PROVIDER_DEFINITIONS.map((def) => {
    const missing = getMissingEnv(def.id);
    const isSandbox =
      (def.id === 'mtn_momo' &&
        (process.env.MTN_MOMO_TARGET_ENV || 'sandbox').toLowerCase() === 'sandbox') ||
      (def.id === 'airtel_money' &&
        (process.env.AIRTEL_MONEY_BASE_URL || 'openapiuat').includes('uat'));
    return {
      id: def.id,
      label: def.label,
      region: def.region,
      currencies: def.currencies,
      configured: missing.length === 0,
      missingEnvVars: missing,
      mode: isSandbox ? 'sandbox' : 'live',
    };
  });
}

export interface InitiatePaymentParams {
  referenceId: string;
  provider: MobileMoneyProviderId;
  amount: number;
  currency: 'XAF' | 'XOF' | 'CDF' | 'EUR';
  phoneNumber: string;
  description: string;
  customerName?: string;
}

export interface ProviderInitResult {
  status: PaymentStatus;
  providerTransactionId?: string;
  checkoutUrl?: string;
  statusMessage: string;
  mode: 'live' | 'sandbox';
}

export class ProviderNotConfiguredError extends Error {
  missingEnvVars: string[];
  provider: MobileMoneyProviderId;

  constructor(provider: MobileMoneyProviderId, missingEnvVars: string[]) {
    super(
      `L’API ${provider} n’est pas encore configurée sur le serveur. Ajoutez les secrets manquants dans Settings > Secrets : ${missingEnvVars.join(', ')}.`
    );
    this.provider = provider;
    this.missingEnvVars = missingEnvVars;
  }
}

async function fetchJsonWithTimeout(url: string, init: RequestInit): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const text = await response.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { rawMessage: text.slice(0, 300) };
    }
  }
  return { ok: response.ok, status: response.status, data };
}

// --- 1. MTN MoMo Collection API ---
async function getMtnMomoToken(): Promise<string> {
  const baseUrl = getValidatedBaseUrl('MTN_MOMO_BASE_URL', 'https://sandbox.momodeveloper.mtn.com');
  const apiUser = process.env.MTN_MOMO_API_USER!.trim();
  const apiKey = process.env.MTN_MOMO_API_KEY!.trim();
  const subscriptionKey = process.env.MTN_MOMO_SUBSCRIPTION_KEY!.trim();
  const basic = Buffer.from(`${apiUser}:${apiKey}`).toString('base64');

  const res = await fetchJsonWithTimeout(`${baseUrl}/collection/token/`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Ocp-Apim-Subscription-Key': subscriptionKey,
    },
  });
  const token = typeof res.data.access_token === 'string' ? res.data.access_token : '';
  if (!res.ok || !token) {
    throw new Error(`Authentification MTN MoMo refusée (HTTP ${res.status}).`);
  }
  return token;
}

async function initiateMtnMomo(params: InitiatePaymentParams): Promise<ProviderInitResult> {
  const baseUrl = getValidatedBaseUrl('MTN_MOMO_BASE_URL', 'https://sandbox.momodeveloper.mtn.com');
  const targetEnv = process.env.MTN_MOMO_TARGET_ENV?.trim() || 'sandbox';
  const subscriptionKey = process.env.MTN_MOMO_SUBSCRIPTION_KEY!.trim();
  const token = await getMtnMomoToken();

  // MTN sandbox only accepts EUR unless configured for live local currency (e.g. XAF)
  const currency = targetEnv === 'sandbox' ? 'EUR' : params.currency;
  const callbackUrl = `${getAppBaseUrl()}/api/payments/webhooks/mtn_momo`;

  const res = await fetchJsonWithTimeout(`${baseUrl}/collection/v1_0/requesttopay`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Reference-Id': params.referenceId,
      'X-Target-Environment': targetEnv,
      'Ocp-Apim-Subscription-Key': subscriptionKey,
      'X-Callback-Url': callbackUrl,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: String(Math.round(params.amount)),
      currency,
      externalId: params.referenceId,
      payer: {
        partyIdType: 'MSISDN',
        partyId: normalizeMsisdn(params.phoneNumber),
      },
      payerMessage: params.description.slice(0, 120),
      payeeNote: 'Bara Page',
    }),
  });

  if (!res.ok && res.status !== 202) {
    const detail = String(res.data.message || res.data.code || `HTTP ${res.status}`);
    throw new Error(`MTN MoMo a refusé la demande : ${detail}`);
  }

  return {
    status: 'pending',
    providerTransactionId: params.referenceId,
    statusMessage: 'Validation envoyée sur votre téléphone MTN MoMo. Confirmez avec votre code PIN.',
    mode: targetEnv === 'sandbox' ? 'sandbox' : 'live',
  };
}

async function checkMtnMomoStatus(referenceId: string): Promise<{ status: PaymentStatus; statusMessage: string }> {
  const baseUrl = getValidatedBaseUrl('MTN_MOMO_BASE_URL', 'https://sandbox.momodeveloper.mtn.com');
  const targetEnv = process.env.MTN_MOMO_TARGET_ENV?.trim() || 'sandbox';
  const subscriptionKey = process.env.MTN_MOMO_SUBSCRIPTION_KEY!.trim();
  const token = await getMtnMomoToken();

  const res = await fetchJsonWithTimeout(
    `${baseUrl}/collection/v1_0/requesttopay/${encodeURIComponent(referenceId)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Target-Environment': targetEnv,
        'Ocp-Apim-Subscription-Key': subscriptionKey,
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Vérification MTN MoMo impossible (HTTP ${res.status}).`);
  }
  const providerStatus = String(res.data.status || '').toUpperCase();
  if (providerStatus === 'SUCCESSFUL') {
    return { status: 'succeeded', statusMessage: 'Paiement MTN MoMo confirmé.' };
  }
  if (providerStatus === 'FAILED') {
    return {
      status: 'failed',
      statusMessage: String(res.data.reason || 'Paiement MTN MoMo refusé ou annulé.'),
    };
  }
  return {
    status: 'pending',
    statusMessage: 'En attente de validation PIN sur votre téléphone MTN MoMo.',
  };
}

// --- 2. Airtel Money Open API ---
async function getAirtelToken(): Promise<string> {
  const baseUrl = getValidatedBaseUrl('AIRTEL_MONEY_BASE_URL', 'https://openapiuat.airtel.africa');
  const res = await fetchJsonWithTimeout(`${baseUrl}/auth/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.AIRTEL_MONEY_CLIENT_ID!.trim(),
      client_secret: process.env.AIRTEL_MONEY_CLIENT_SECRET!.trim(),
      grant_type: 'client_credentials',
    }),
  });
  const token = typeof res.data.access_token === 'string' ? res.data.access_token : '';
  if (!res.ok || !token) {
    throw new Error(`Authentification Airtel Money refusée (HTTP ${res.status}).`);
  }
  return token;
}

async function initiateAirtelMoney(params: InitiatePaymentParams): Promise<ProviderInitResult> {
  const baseUrl = getValidatedBaseUrl('AIRTEL_MONEY_BASE_URL', 'https://openapiuat.airtel.africa');
  const country = (process.env.AIRTEL_MONEY_COUNTRY?.trim() || 'CG').toUpperCase();
  const currency = (process.env.AIRTEL_MONEY_CURRENCY?.trim() || params.currency).toUpperCase();
  const token = await getAirtelToken();

  // Airtel expects national subscriber number without country dial prefix
  const fullDigits = normalizeMsisdn(params.phoneNumber);
  const subscriberDigits =
    country === 'CG' && fullDigits.startsWith('242') ? fullDigits.slice(3) : fullDigits;

  const res = await fetchJsonWithTimeout(`${baseUrl}/merchant/v1/payments/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Country': country,
      'X-Currency': currency,
    },
    body: JSON.stringify({
      reference: params.description.slice(0, 48),
      subscriber: {
        country,
        currency,
        msisdn: subscriberDigits,
      },
      transaction: {
        amount: Math.round(params.amount),
        country,
        currency,
        id: params.referenceId,
      },
    }),
  });

  if (!res.ok) {
    const statusObj = (res.data.status as Record<string, unknown>) || {};
    throw new Error(
      `Airtel Money a refusé la demande : ${String(statusObj.message || `HTTP ${res.status}`)}`
    );
  }
  const dataObj = (res.data.data as Record<string, unknown>) || {};
  const txObj = (dataObj.transaction as Record<string, unknown>) || {};
  const isUat = baseUrl.includes('uat');

  return {
    status: 'pending',
    providerTransactionId: String(txObj.id || params.referenceId),
    statusMessage:
      'Validation envoyée sur votre téléphone Airtel Money. Confirmez la transaction avec votre code PIN.',
    mode: isUat ? 'sandbox' : 'live',
  };
}

async function checkAirtelStatus(referenceId: string): Promise<{ status: PaymentStatus; statusMessage: string }> {
  const baseUrl = getValidatedBaseUrl('AIRTEL_MONEY_BASE_URL', 'https://openapiuat.airtel.africa');
  const country = (process.env.AIRTEL_MONEY_COUNTRY?.trim() || 'CG').toUpperCase();
  const currency = (process.env.AIRTEL_MONEY_CURRENCY?.trim() || 'XAF').toUpperCase();
  const token = await getAirtelToken();

  const res = await fetchJsonWithTimeout(
    `${baseUrl}/standard/v1/payments/${encodeURIComponent(referenceId)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Country': country,
        'X-Currency': currency,
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Vérification Airtel Money impossible (HTTP ${res.status}).`);
  }
  const dataObj = (res.data.data as Record<string, unknown>) || {};
  const txObj = (dataObj.transaction as Record<string, unknown>) || {};
  const code = String(txObj.status || '').toUpperCase();
  if (code === 'TS') {
    return { status: 'succeeded', statusMessage: 'Paiement Airtel Money confirmé.' };
  }
  if (code === 'TF') {
    return {
      status: 'failed',
      statusMessage: String(txObj.message || 'Paiement Airtel Money refusé ou expiré.'),
    };
  }
  return {
    status: 'pending',
    statusMessage: 'En attente de validation PIN sur Airtel Money.',
  };
}

// --- 3. Orange Money WebPay API ---
async function getOrangeToken(): Promise<string> {
  const baseUrl = getValidatedBaseUrl('ORANGE_MONEY_BASE_URL', 'https://api.orange.com');
  const clientId = process.env.ORANGE_MONEY_CLIENT_ID!.trim();
  const clientSecret = process.env.ORANGE_MONEY_CLIENT_SECRET!.trim();
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const res = await fetchJsonWithTimeout(`${baseUrl}/oauth/v3/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  const token = typeof res.data.access_token === 'string' ? res.data.access_token : '';
  if (!res.ok || !token) {
    throw new Error(`Authentification Orange Money refusée (HTTP ${res.status}).`);
  }
  return token;
}

async function initiateOrangeMoney(params: InitiatePaymentParams): Promise<ProviderInitResult> {
  const baseUrl = getValidatedBaseUrl('ORANGE_MONEY_BASE_URL', 'https://api.orange.com');
  const country = (process.env.ORANGE_MONEY_COUNTRY?.trim() || 'cm').toLowerCase();
  const merchantKey = process.env.ORANGE_MONEY_MERCHANT_KEY!.trim();
  const token = await getOrangeToken();
  const appUrl = getAppBaseUrl();

  const res = await fetchJsonWithTimeout(`${baseUrl}/orange-money-webpay/${encodeURIComponent(country)}/v1/webpayment`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      merchant_key: merchantKey,
      currency: params.currency,
      order_id: params.referenceId,
      amount: Math.round(params.amount),
      return_url: `${appUrl}/?payment_ref=${encodeURIComponent(params.referenceId)}`,
      cancel_url: `${appUrl}/?payment_ref=${encodeURIComponent(params.referenceId)}&cancelled=1`,
      notif_url: `${appUrl}/api/payments/webhooks/orange_money`,
      lang: 'fr',
      reference: params.description.slice(0, 30),
    }),
  });

  if (!res.ok) {
    throw new Error(`Orange Money a refusé la demande (HTTP ${res.status}).`);
  }
  const checkoutUrl = isSafeHttpsUrl(String(res.data.payment_url || ''));
  return {
    status: 'pending',
    providerTransactionId: String(res.data.pay_token || params.referenceId),
    checkoutUrl,
    statusMessage: checkoutUrl
      ? 'Ouvrez la page sécurisée Orange Money pour valider le paiement.'
      : 'Session Orange Money initialisée. Vérifiez votre téléphone.',
    mode: 'live',
  };
}

// --- 4. Wave Checkout API ---
async function initiateWave(params: InitiatePaymentParams): Promise<ProviderInitResult> {
  const apiKey = process.env.WAVE_API_KEY!.trim();
  const appUrl = getAppBaseUrl();

  const res = await fetchJsonWithTimeout('https://api.wave.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: String(Math.round(params.amount)),
      currency: params.currency,
      client_reference: params.referenceId,
      success_url: `${appUrl}/?payment_ref=${encodeURIComponent(params.referenceId)}`,
      error_url: `${appUrl}/?payment_ref=${encodeURIComponent(params.referenceId)}&cancelled=1`,
    }),
  });

  if (!res.ok) {
    throw new Error(`Wave a refusé la demande : ${String(res.data.message || `HTTP ${res.status}`)}`);
  }

  const checkoutUrl = isSafeHttpsUrl(String(res.data.wave_launch_url || ''));
  return {
    status: 'pending',
    providerTransactionId: String(res.data.id || params.referenceId),
    checkoutUrl,
    statusMessage: 'Cliquez sur le bouton pour ouvrir Wave et confirmer le paiement.',
    mode: 'live',
  };
}

async function checkWaveStatus(providerTxId: string): Promise<{ status: PaymentStatus; statusMessage: string }> {
  const apiKey = process.env.WAVE_API_KEY!.trim();
  const res = await fetchJsonWithTimeout(
    `https://api.wave.com/v1/checkout/sessions/${encodeURIComponent(providerTxId)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Vérification Wave impossible (HTTP ${res.status}).`);
  }
  const paymentStatus = String(res.data.payment_status || '').toLowerCase();
  const checkoutStatus = String(res.data.checkout_status || '').toLowerCase();
  if (paymentStatus === 'succeeded') {
    return { status: 'succeeded', statusMessage: 'Paiement Wave confirmé.' };
  }
  if (checkoutStatus === 'expired') {
    return { status: 'expired', statusMessage: 'La session Wave a expiré.' };
  }
  if (paymentStatus === 'cancelled') {
    return { status: 'failed', statusMessage: 'Paiement Wave annulé.' };
  }
  return { status: 'pending', statusMessage: 'En attente de confirmation dans l’application Wave.' };
}

// --- 5. Moov Money / Agrégateur CinetPay v2 ---
async function initiateCinetPay(params: InitiatePaymentParams): Promise<ProviderInitResult> {
  const apiKey = process.env.CINETPAY_API_KEY!.trim();
  const siteId = process.env.CINETPAY_SITE_ID!.trim();
  const appUrl = getAppBaseUrl();

  const res = await fetchJsonWithTimeout('https://api-checkout.cinetpay.com/v2/payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apikey: apiKey,
      site_id: siteId,
      transaction_id: params.referenceId,
      amount: Math.round(params.amount),
      currency: params.currency,
      description: params.description.slice(0, 120),
      notify_url: `${appUrl}/api/payments/webhooks/moov_money`,
      return_url: `${appUrl}/?payment_ref=${encodeURIComponent(params.referenceId)}`,
      channels: 'MOBILE_MONEY',
      lang: 'fr',
      customer_name: params.customerName || 'Client Bara Page',
      customer_phone_number: normalizeMsisdn(params.phoneNumber),
    }),
  });

  const code = String(res.data.code || '');
  const dataObj = (res.data.data as Record<string, unknown>) || {};
  const checkoutUrl = isSafeHttpsUrl(String(dataObj.payment_url || ''));

  if (!res.ok || (code && code !== '201')) {
    throw new Error(`CinetPay / Moov Money : ${String(res.data.message || `HTTP ${res.status}`)}`);
  }

  return {
    status: 'pending',
    providerTransactionId: String(dataObj.payment_token || params.referenceId),
    checkoutUrl,
    statusMessage: checkoutUrl
      ? 'Ouvrez la page sécurisée Mobile Money (Moov Money) pour finaliser.'
      : 'Demande de paiement Moov Money initialisée.',
    mode: 'live',
  };
}

async function checkCinetPayStatus(referenceId: string): Promise<{ status: PaymentStatus; statusMessage: string }> {
  const apiKey = process.env.CINETPAY_API_KEY!.trim();
  const siteId = process.env.CINETPAY_SITE_ID!.trim();

  const res = await fetchJsonWithTimeout('https://api-checkout.cinetpay.com/v2/payment/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apikey: apiKey,
      site_id: siteId,
      transaction_id: referenceId,
    }),
  });
  if (!res.ok) {
    throw new Error(`Vérification CinetPay impossible (HTTP ${res.status}).`);
  }
  const code = String(res.data.code || '');
  const dataObj = (res.data.data as Record<string, unknown>) || {};
  const statusStr = String(dataObj.status || '').toUpperCase();
  if (code === '00' && statusStr === 'ACCEPTED') {
    return { status: 'succeeded', statusMessage: 'Paiement Moov Money confirmé.' };
  }
  if (statusStr === 'REFUSED') {
    return { status: 'failed', statusMessage: 'Paiement Moov Money refusé.' };
  }
  return { status: 'pending', statusMessage: 'En attente de confirmation Mobile Money.' };
}

export async function initiateMobileMoneyPayment(
  params: InitiatePaymentParams
): Promise<ProviderInitResult> {
  const missing = getMissingEnv(params.provider);
  if (missing.length > 0) {
    throw new ProviderNotConfiguredError(params.provider, missing);
  }

  switch (params.provider) {
    case 'mtn_momo':
      return initiateMtnMomo(params);
    case 'airtel_money':
      return initiateAirtelMoney(params);
    case 'orange_money':
      return initiateOrangeMoney(params);
    case 'wave':
      return initiateWave(params);
    case 'moov_money':
      return initiateCinetPay(params);
  }
}

export async function checkMobileMoneyPaymentStatus(
  tx: MobileMoneyTransaction
): Promise<{ status: PaymentStatus; statusMessage: string }> {
  const missing = getMissingEnv(tx.provider);
  if (missing.length > 0) {
    return {
      status: tx.status,
      statusMessage: 'En attente de configuration des identifiants API sur le serveur.',
    };
  }

  switch (tx.provider) {
    case 'mtn_momo':
      return checkMtnMomoStatus(tx.referenceId);
    case 'airtel_money':
      return checkAirtelStatus(tx.referenceId);
    case 'wave':
      return checkWaveStatus(tx.providerTransactionId || tx.referenceId);
    case 'moov_money':
      return checkCinetPayStatus(tx.referenceId);
    case 'orange_money':
      return {
        status: tx.status,
        statusMessage: 'En attente de confirmation webhook Orange Money.',
      };
  }
}

export function verifyWaveWebhookSignature(rawBody: string, headerValue?: string): boolean {
  const secret = process.env.WAVE_WEBHOOK_SECRET?.trim();
  if (!secret || !headerValue) return false;
  // Header format: t=<timestamp>,v1=<hex>
  const parts = Object.fromEntries(
    headerValue.split(',').map((segment) => {
      const idx = segment.indexOf('=');
      return idx > -1 ? [segment.slice(0, idx).trim(), segment.slice(idx + 1).trim()] : ['', ''];
    })
  );
  const timestamp = parts.t;
  const sig = parts.v1;
  if (!timestamp || !sig) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}${rawBody}`)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}
