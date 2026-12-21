import type { ComponentReceipt } from '../types/receipt';
import { sanitizeReceiptFileName, validateReceiptPayload } from '../domain/receiptValidation';

export function dataUrlToSafeBlob(dataUrl: string, expectedMime: string): Blob | null {
  try {
    const lowerUrl = dataUrl.toLowerCase();
    const expectedPrefix = `data:${expectedMime.toLowerCase()};base64,`;
    if (!lowerUrl.startsWith(expectedPrefix)) {
      return null;
    }
    const base64Body = dataUrl.slice(expectedPrefix.length);
    const binary = atob(base64Body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: expectedMime.toLowerCase() });
  } catch {
    return null;
  }
}

export function downloadReceiptSafe(
  receipt: Pick<ComponentReceipt, 'fileName' | 'fileType' | 'fileSize' | 'dataUrl'>
): boolean {
  const check = validateReceiptPayload(receipt);
  if (!check.valid) {
    return false;
  }

  const blob = dataUrlToSafeBlob(receipt.dataUrl, receipt.fileType);
  if (!blob) {
    return false;
  }

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = sanitizeReceiptFileName(receipt.fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);
  return true;
}
