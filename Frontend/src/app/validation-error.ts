import { HttpErrorResponse } from '@angular/common/http';

export function getServerErrorMessage(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse)) {
    return null;
  }

  const body: unknown = error.error;
  if (typeof body === 'string') {
    return body.trim() || null;
  }
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  if ('message' in body && typeof body.message === 'string' && body.message.trim()) {
    return body.message.trim();
  }
  if ('detail' in body && typeof body.detail === 'string' && body.detail.trim()) {
    return body.detail.trim();
  }
  return null;
}

export function getValidationErrorMessage(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse) || error.status !== 400) {
    return null;
  }

  const body: unknown = error.error;
  if (typeof body !== 'object' || body === null || !('fieldErrors' in body)) {
    return null;
  }

  const fieldErrors = body.fieldErrors;
  if (typeof fieldErrors !== 'object' || fieldErrors === null || Array.isArray(fieldErrors)) {
    return null;
  }

  const messages = Object.entries(fieldErrors)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([field, message]) => `${field}: ${message}`);

  return messages.length > 0
    ? `Please correct the following: ${messages.join('; ')}`
    : null;
}
