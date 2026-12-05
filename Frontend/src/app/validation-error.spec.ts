import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { getServerErrorMessage, getValidationErrorMessage } from './validation-error';

describe('getServerErrorMessage', () => {
  it('extracts a server message or problem detail from HTTP errors', () => {
    expect(getServerErrorMessage(new HttpErrorResponse({
      status: 409,
      error: { message: 'Username is not unique.' },
    }))).toBe('Username is not unique.');
    expect(getServerErrorMessage(new HttpErrorResponse({
      status: 409,
      error: { detail: 'Record already exists.' },
    }))).toBe('Record already exists.');
  });

  it('returns null when the response has no readable message', () => {
    expect(getServerErrorMessage(new HttpErrorResponse({ status: 409 }))).toBeNull();
    expect(getServerErrorMessage(new Error('failed'))).toBeNull();
  });
});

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
