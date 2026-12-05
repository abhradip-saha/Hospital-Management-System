import { HttpErrorResponse } from '@angular/common/http';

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
