import {
  ALLOWED_RECEIPT_MIME_TYPES,
  MAX_RECEIPT_FILE_SIZE_BYTES,
  type AllowedReceiptMimeType,
} from '../types/receipt';

export const MAX_SINGLE_RECEIPT_DATA_URL_CHARS =
  Math.ceil(MAX_RECEIPT_FILE_SIZE_BYTES * 1.4) + 1024;

export type ReceiptValidationErrorCode =
  | 'invalid_object'
  | 'empty_file_name'
  | 'unsupported_mime'
  | 'invalid_size'
  | 'size_exceeded'
  | 'invalid_data_url'
  | 'mime_mismatch'
  | 'data_url_too_large';

export type ReceiptValidationResult =
  | { valid: true }
  | { valid: false; code: ReceiptValidationErrorCode };

export interface ReceiptPayloadLike {
  fileName?: unknown;
  fileType?: unknown;
  fileSize?: unknown;
  dataUrl?: unknown;
}

export function sanitizeReceiptFileName(fileName: string): string {
  const cleaned = String(fileName || '')
    .replace(/\.\./g, '_')
    .replace(/[/\\?%*:|"<>]/g, '_')
    .replace(/^\.+/, '')
    .trim();
  return cleaned || 'download';
}

export function isAllowedReceiptMimeType(value: unknown): value is AllowedReceiptMimeType {
  return (
    typeof value === 'string' &&
    ALLOWED_RECEIPT_MIME_TYPES.includes(value.toLowerCase() as AllowedReceiptMimeType)
  );
}

export function validateReceiptPayload(receipt: ReceiptPayloadLike): ReceiptValidationResult {
  if (!receipt || typeof receipt !== 'object') {
    return { valid: false, code: 'invalid_object' };
  }

  if (typeof receipt.fileName !== 'string' || receipt.fileName.trim().length === 0) {
    return { valid: false, code: 'empty_file_name' };
  }

  if (!isAllowedReceiptMimeType(receipt.fileType)) {
    return { valid: false, code: 'unsupported_mime' };
  }
  const normalizedMime = receipt.fileType.toLowerCase();

  if (
    typeof receipt.fileSize !== 'number' ||
    !Number.isFinite(receipt.fileSize) ||
    receipt.fileSize <= 0
  ) {
    return { valid: false, code: 'invalid_size' };
  }

  if (receipt.fileSize > MAX_RECEIPT_FILE_SIZE_BYTES) {
    return { valid: false, code: 'size_exceeded' };
  }

  if (typeof receipt.dataUrl !== 'string' || !receipt.dataUrl.toLowerCase().startsWith('data:')) {
    return { valid: false, code: 'invalid_data_url' };
  }

  if (receipt.dataUrl.length > MAX_SINGLE_RECEIPT_DATA_URL_CHARS) {
    return { valid: false, code: 'data_url_too_large' };
  }

  const lowerUrl = receipt.dataUrl.toLowerCase();
  const hasAllowedPrefix = ALLOWED_RECEIPT_MIME_TYPES.some((mime) =>
    lowerUrl.startsWith(`data:${mime};base64,`)
  );
  if (!hasAllowedPrefix) {
    return { valid: false, code: 'mime_mismatch' };
  }

  const expectedPrefix = `data:${normalizedMime};base64,`;
  if (!lowerUrl.startsWith(expectedPrefix)) {
    return { valid: false, code: 'mime_mismatch' };
  }

  const payload = receipt.dataUrl.slice(expectedPrefix.length).trim();
  if (payload.length === 0) {
    return { valid: false, code: 'invalid_data_url' };
  }

  return { valid: true };
}
