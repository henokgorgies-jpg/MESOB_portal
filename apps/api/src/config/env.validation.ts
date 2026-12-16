import * as net from 'node:net';

const WEAK_JWT_SECRETS = new Set<string>([
  'wolkite-mesob-jwt-secret-key-default-2024',
  'change-this-to-a-random-64-char-string-in-production',
  'change-this-too-different-from-above',
  'jwt_super_secret_key_change_in_production',
  'jwt_refresh_secret_key_change_in_production',
]);

const DEFAULT_DEV_ORIGIN = 'http://127.0.0.1:3000';
const DEFAULT_TRUSTED_PROXY_IPS = ['127.0.0.1', '::1'];

export interface ValidatedEnvConfig extends Record<string, unknown> {
  NODE_ENV: string;
  JWT_SECRET: string;
  JWT_REFRESH_SECRET: string;
  APP_URL: string;
  allowedOrigins: string[];
  trustedProxyIps: string[];
}

function validateJwtSecret(name: 'JWT_SECRET' | 'JWT_REFRESH_SECRET', raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new Error(`Startup configuration error: ${name} is required.`);
  }
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 32) {
    throw new Error(
      `Startup configuration error: ${name} must be non-blank and at least 32 characters.`,
    );
  }
  if (WEAK_JWT_SECRETS.has(trimmed)) {
    throw new Error(
      `Startup configuration error: ${name} uses a known weak or template value.`,
    );
  }
  return trimmed;
}

export function validateOriginUrl(raw: unknown, envName: string): string {
  if (typeof raw !== 'string') {
    throw new Error(`Startup configuration error: ${envName} must be a valid origin URL.`);
  }
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '*' || trimmed === 'true' || trimmed.includes('*')) {
    throw new Error(
      `Startup configuration error: ${envName} contains a disallowed wildcard or empty origin.`,
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Startup configuration error: ${envName} is not a valid URL.`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      `Startup configuration error: ${envName} must use http: or https: protocol.`,
    );
  }

  if (parsed.username !== '' || parsed.password !== '') {
    throw new Error(
      `Startup configuration error: ${envName} must not contain embedded credentials.`,
    );
  }

  if (
    parsed.pathname !== '/' ||
    parsed.search !== '' ||
    parsed.hash !== '' ||
    trimmed.endsWith('?') ||
    trimmed.endsWith('#') ||
    parsed.origin !== trimmed.replace(/\/+$/, '')
  ) {
    throw new Error(
      `Startup configuration error: ${envName} must be a pure origin without path, query, or fragment.`,
    );
  }

  return parsed.origin;
}

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.');
  if (parts.length !== 4) {
    throw new Error(`Invalid IPv4 address in TRUSTED_PROXY_IPS: ${ip}`);
  }
  let value = 0;
  for (const part of parts) {
    const octet = Number(part);
    if (!Number.isInteger(octet) || octet < 0 || octet > 255 || String(octet) !== part) {
      throw new Error(`Invalid IPv4 octet in TRUSTED_PROXY_IPS: ${ip}`);
    }
    value = ((value << 8) | octet) >>> 0;
  }
  return value;
}

function normalizeIp(rawIp: string): string {
  const trimmed = rawIp.trim();
  return trimmed.toLowerCase().startsWith('::ffff:') ? trimmed.slice(7) : trimmed;
}

function parseTrustedProxyEntries(raw: unknown): string[] {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return [...DEFAULT_TRUSTED_PROXY_IPS];
  }
  const entries = String(raw)
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (entries.length === 0) {
    return [...DEFAULT_TRUSTED_PROXY_IPS];
  }

  for (const entry of entries) {
    if (entry.includes('/')) {
      const [baseIp, prefixRaw] = entry.split('/');
      const normalizedBase = normalizeIp(baseIp ?? '');
      const prefix = Number(prefixRaw);
      if (!net.isIPv4(normalizedBase) || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
        throw new Error(
          `Startup configuration error: invalid CIDR entry in TRUSTED_PROXY_IPS (${entry}).`,
        );
      }
    } else {
      const normalized = normalizeIp(entry);
      if (net.isIP(normalized) === 0) {
        throw new Error(
          `Startup configuration error: invalid IP entry in TRUSTED_PROXY_IPS (${entry}).`,
        );
      }
    }
  }

  return entries;
}

export function createTrustProxyMatcher(
  trustedProxyIps: string[] = DEFAULT_TRUSTED_PROXY_IPS,
): (ip: string, hopIndex: number) => boolean {
  const exactIps = new Set<string>();
  const cidrRules: Array<{ network: number; mask: number }> = [];

  for (const entry of trustedProxyIps) {
    if (entry.includes('/')) {
      const [baseIp, prefixRaw] = entry.split('/');
      const prefix = Number(prefixRaw);
      const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
      const network = (ipv4ToInt(normalizeIp(baseIp)) & mask) >>> 0;
      cidrRules.push({ network, mask });
    } else {
      exactIps.add(normalizeIp(entry));
    }
  }

  return (ip: string, hopIndex: number): boolean => {
    if (hopIndex !== 0 || typeof ip !== 'string') {
      return false;
    }
    const normalized = normalizeIp(ip);
    if (exactIps.has(normalized)) {
      return true;
    }
    if (net.isIPv4(normalized) && cidrRules.length > 0) {
      const addrInt = ipv4ToInt(normalized);
      return cidrRules.some((rule) => ((addrInt & rule.mask) >>> 0) === rule.network);
    }
    return false;
  };
}

export function createCorsOriginChecker(allowedOrigins: Iterable<string>) {
  const allowlist = new Set(allowedOrigins);
  return (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ): void => {
    if (!origin) {
      callback(null, false);
      return;
    }
    callback(null, allowlist.has(origin));
  };
}

export function validateEnv(config: Record<string, unknown>): ValidatedEnvConfig {
  const nodeEnv = typeof config.NODE_ENV === 'string' && config.NODE_ENV.trim()
    ? config.NODE_ENV.trim()
    : 'development';

  const jwtSecret = validateJwtSecret('JWT_SECRET', config.JWT_SECRET);
  const jwtRefreshSecret = validateJwtSecret('JWT_REFRESH_SECRET', config.JWT_REFRESH_SECRET);

  if (jwtSecret === jwtRefreshSecret) {
    throw new Error(
      'Startup configuration error: JWT_SECRET and JWT_REFRESH_SECRET must be distinct.',
    );
  }

  let primaryOrigin: string;
  if (config.APP_URL !== undefined) {
    primaryOrigin = validateOriginUrl(config.APP_URL, 'APP_URL');
  } else if (nodeEnv === 'production') {
    throw new Error(
      'Startup configuration error: APP_URL is required when NODE_ENV=production.',
    );
  } else {
    primaryOrigin = DEFAULT_DEV_ORIGIN;
  }

  const allowedOriginsSet = new Set<string>([primaryOrigin]);

  if (typeof config.CORS_ORIGINS === 'string' && config.CORS_ORIGINS.trim() !== '') {
    const extras = config.CORS_ORIGINS.split(',').map((s) => s.trim());
    for (const extra of extras) {
      if (!extra) {
        throw new Error(
          'Startup configuration error: CORS_ORIGINS contains an empty origin entry.',
        );
      }
      allowedOriginsSet.add(validateOriginUrl(extra, 'CORS_ORIGINS'));
    }
  }

  const trustedProxyIps = parseTrustedProxyEntries(config.TRUSTED_PROXY_IPS);

  return {
    ...config,
    NODE_ENV: nodeEnv,
    JWT_SECRET: jwtSecret,
    JWT_REFRESH_SECRET: jwtRefreshSecret,
    APP_URL: primaryOrigin,
    allowedOrigins: Array.from(allowedOriginsSet),
    trustedProxyIps,
  };
}
