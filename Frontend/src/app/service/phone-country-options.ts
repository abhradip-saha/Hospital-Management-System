import {
  CountryCode,
  getCountries,
  getCountryCallingCode,
} from 'libphonenumber-js';

export interface PhoneCountryOption {
  code: CountryCode;
  name: string;
  flag: string;
  callingCode: string;
}

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

function getFlagEmoji(countryCode: string): string {
  return Array.from(countryCode.toUpperCase())
    .map((character) => String.fromCodePoint(127397 + character.charCodeAt(0)))
    .join('');
}

export const phoneCountryOptions: PhoneCountryOption[] = getCountries()
  .map((code) => ({
    code,
    name: countryNames.of(code) ?? code,
    flag: getFlagEmoji(code),
    callingCode: `+${getCountryCallingCode(code)}`,
  }))
  .sort((first, second) => first.name.localeCompare(second.name));
