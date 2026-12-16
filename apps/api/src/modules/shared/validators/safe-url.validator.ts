import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

export interface SafeUrlOptions {
  allowRelativeUploads?: boolean;
  allowRelativePath?: boolean;
  allowHttp?: boolean;
}

export function isSafeUrlValue(value: unknown, options: SafeUrlOptions = {}): boolean {
  if (typeof value !== 'string') {
    return false;
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048 || /[\s\u0000-\u001f]/.test(trimmed)) {
    return false;
  }

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('\\') || trimmed.includes('..')) {
      return false;
    }
    if (options.allowRelativePath) {
      return /^\/[a-zA-Z0-9\-._~:/?#[\]@!$&'()*+,;=%]*$/.test(trimmed);
    }
    if (options.allowRelativeUploads) {
      return /^\/uploads\/[a-zA-Z0-9\-._/]+$/.test(trimmed);
    }
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) {
      return false;
    }
    if (parsed.protocol === 'https:') {
      return true;
    }
    if (options.allowHttp && parsed.protocol === 'http:') {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function IsSafeUrl(
  options: SafeUrlOptions = {},
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isSafeUrl',
      target: object.constructor,
      propertyName,
      constraints: [options],
      options: {
        message: `${propertyName} must be a valid https URL or safe relative path`,
        ...validationOptions,
      },
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const opts = (args.constraints?.[0] ?? {}) as SafeUrlOptions;
          return isSafeUrlValue(value, opts);
        },
      },
    });
  };
}
