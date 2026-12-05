import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { getValidationErrorMessage } from './validation-error';

describe('getValidationErrorMessage', () => {
  it('formats server field errors for display', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        message: 'Validation failed.',
        fieldErrors: {
          name: 'Name is required.',
          age: 'Age must be a non-negative whole number.',
        },
      },
    });

    expect(getValidationErrorMessage(error)).toBe(
      'Please correct the following: name: Name is required.; age: Age must be a non-negative whole number.',
    );
  });

  it('returns null when the response has no field errors', () => {
    expect(getValidationErrorMessage(new HttpErrorResponse({ status: 400 }))).toBeNull();
    expect(getValidationErrorMessage(new HttpErrorResponse({ status: 500 }))).toBeNull();
  });
});
