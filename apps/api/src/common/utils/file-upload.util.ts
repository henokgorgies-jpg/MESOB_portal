import { BadRequestException, NotFoundException } from '@nestjs/common';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadedDocumentFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface VerifiedDocumentMetadata {
  docId: string;
  safeOriginalName: string;
  canonicalExt: '.pdf' | '.png' | '.jpg';
  canonicalMime: 'application/pdf' | 'image/png' | 'image/jpeg';
  fileSize: number;
}

export function resolvePrivateUploadRoot(): string {
  const configured = process.env.UPLOAD_STORAGE_DIR?.trim();
  const root = configured
    ? path.resolve(configured)
    : path.resolve(process.cwd(), '.private-uploads');
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  return root;
}

function assertSafeIdentifier(value: string, label: string): string {
  if (!value || !/^[a-zA-Z0-9_-]{1,120}$/.test(value)) {
    throw new BadRequestException(`Invalid ${label}`);
  }
  return value;
}

function sanitizeDisplayFileName(rawName: string): string {
  const base = path.basename(String(rawName || 'document')).replace(/[^\w.\- ]+/g, '_').trim();
  const bounded = base.slice(0, 120);
  if (!bounded || bounded === '.' || bounded === '..') {
    return 'document';
  }
  return bounded;
}

function detectMagicType(buffer: Buffer): {
  allowedExts: ReadonlyArray<string>;
  canonicalExt: '.pdf' | '.png' | '.jpg';
  canonicalMime: 'application/pdf' | 'image/png' | 'image/jpeg';
} | null {
  if (buffer.length >= 5) {
    // PDF: %PDF-
    if (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46 &&
      buffer[4] === 0x2d
    ) {
      return {
        allowedExts: ['.pdf'],
        canonicalExt: '.pdf',
        canonicalMime: 'application/pdf',
      };
    }
  }

  if (buffer.length >= 8) {
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return {
        allowedExts: ['.png'],
        canonicalExt: '.png',
        canonicalMime: 'image/png',
      };
    }
  }

  if (buffer.length >= 3) {
    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return {
        allowedExts: ['.jpg', '.jpeg'],
        canonicalExt: '.jpg',
        canonicalMime: 'image/jpeg',
      };
    }
  }

  return null;
}

export function validateUploadedDocument(
  file: UploadedDocumentFile | undefined,
): VerifiedDocumentMetadata {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new BadRequestException('Document file is required');
  }
  if (file.size <= 0 || file.buffer.length <= 0) {
    throw new BadRequestException('Uploaded document is empty');
  }
  if (file.size > MAX_DOCUMENT_BYTES || file.buffer.length > MAX_DOCUMENT_BYTES) {
    throw new BadRequestException('Document exceeds maximum allowed size of 5 MB');
  }

  const safeOriginalName = sanitizeDisplayFileName(file.originalname);
  const ext = path.extname(safeOriginalName).toLowerCase();
  if (!['.pdf', '.png', '.jpg', '.jpeg'].includes(ext)) {
    throw new BadRequestException('Unsupported file extension. Allowed: PDF, JPG, PNG');
  }

  const detected = detectMagicType(file.buffer);
  if (!detected || !detected.allowedExts.includes(ext)) {
    throw new BadRequestException(
      'Uploaded file content does not match an allowed PDF, JPEG, or PNG signature',
    );
  }

  return {
    docId: crypto.randomUUID(),
    safeOriginalName,
    canonicalExt: detected.canonicalExt,
    canonicalMime: detected.canonicalMime,
    fileSize: file.buffer.length,
  };
}

export function resolveStoredDocumentPath(
  applicationId: string,
  docId: string,
  ext: string,
): string {
  const safeAppId = assertSafeIdentifier(applicationId, 'applicationId');
  const safeDocId = assertSafeIdentifier(docId, 'documentId');
  const safeExt = ext === '.pdf' || ext === '.png' || ext === '.jpg' ? ext : null;
  if (!safeExt) {
    throw new BadRequestException('Unsupported stored file extension');
  }

  const root = resolvePrivateUploadRoot();
  const appDir = path.resolve(root, 'applications', safeAppId);
  const resolved = path.resolve(appDir, `${safeDocId}${safeExt}`);
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new BadRequestException('Invalid storage path');
  }
  return resolved;
}

export async function writeStoredDocument(
  applicationId: string,
  metadata: VerifiedDocumentMetadata,
  buffer: Buffer,
): Promise<string> {
  if (isSupabaseStorageEnabled()) {
    const objectPath = buildObjectKey(applicationId, metadata.docId, metadata.canonicalExt);
    const { url, headers } = getSupabaseStorageConfig(metadata.canonicalMime);
    const res = await fetch(`${url}/object/${objectPath}`, {
      method: 'POST',
      headers: { ...headers, 'x-upsert': 'false' },
      body: new Uint8Array(buffer),
    });
    if (!res.ok) {
      throw new BadRequestException('Failed to store document in private object storage');
    }
    return objectPath;
  }

  const filePath = resolveStoredDocumentPath(
    applicationId,
    metadata.docId,
    metadata.canonicalExt,
  );
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  fs.writeFileSync(filePath, buffer, { mode: 0o600, flag: 'wx' });
  return filePath;
}

export function mimeToCanonicalExt(mimeType: string): '.pdf' | '.png' | '.jpg' {
  if (mimeType === 'application/pdf') return '.pdf';
  if (mimeType === 'image/png') return '.png';
  if (mimeType === 'image/jpeg') return '.jpg';
  throw new BadRequestException('Unsupported document MIME type');
}

export async function readStoredDocumentBuffer(
  applicationId: string,
  docId: string,
  mimeType: string,
): Promise<Buffer> {
  const ext = mimeToCanonicalExt(mimeType);
  if (isSupabaseStorageEnabled()) {
    const objectPath = buildObjectKey(applicationId, docId, ext);
    const { url, headers } = getSupabaseStorageConfig();
    const res = await fetch(`${url}/object/authenticated/${objectPath}`, {
      method: 'GET',
      headers,
    });
    if (!res.ok) {
      throw new NotFoundException('Stored document file is unavailable');
    }
    return Buffer.from(await res.arrayBuffer());
  }

  const filePath = resolveStoredDocumentPath(applicationId, docId, ext);
  if (!fs.existsSync(filePath)) {
    throw new NotFoundException('Stored document file is unavailable');
  }
  return fs.readFileSync(filePath);
}

export async function deleteStoredDocumentIfExists(
  applicationId: string,
  docId: string,
  mimeType: string,
): Promise<void> {
  const ext = mimeToCanonicalExt(mimeType);
  if (isSupabaseStorageEnabled()) {
    const objectPath = buildObjectKey(applicationId, docId, ext);
    const { url, headers } = getSupabaseStorageConfig();
    await fetch(`${url}/object/${objectPath}`, {
      method: 'DELETE',
      headers,
    });
    return;
  }

  const filePath = resolveStoredDocumentPath(applicationId, docId, ext);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

function isSupabaseStorageEnabled(): boolean {
  return process.env.UPLOAD_STORAGE_DRIVER?.trim().toLowerCase() === 'supabase';
}

function buildObjectKey(applicationId: string, docId: string, ext: string): string {
  const safeAppId = assertSafeIdentifier(applicationId, 'applicationId');
  const safeDocId = assertSafeIdentifier(docId, 'documentId');
  const safeExt = ext === '.pdf' || ext === '.png' || ext === '.jpg' ? ext : null;
  if (!safeExt) {
    throw new BadRequestException('Unsupported stored file extension');
  }
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim();
  if (!bucket) {
    throw new BadRequestException('SUPABASE_STORAGE_BUCKET must be explicitly configured');
  }
  return `${encodeURIComponent(bucket)}/applications/${safeAppId}/${safeDocId}${safeExt}`;
}

function getSupabaseStorageConfig(contentType?: string) {
  const baseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!baseUrl || !serviceKey) {
    throw new BadRequestException('Private Supabase object storage is not configured');
  }
  return {
    url: `${baseUrl}/storage/v1`,
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      ...(contentType ? { 'Content-Type': contentType } : {}),
    },
  };
}
