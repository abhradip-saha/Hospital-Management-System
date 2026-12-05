package com.Hospital.Management.System.validation;

import com.google.i18n.phonenumbers.NumberParseException;
import com.google.i18n.phonenumbers.PhoneNumberUtil;
import com.google.i18n.phonenumbers.Phonenumber.PhoneNumber;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class PhoneNumberValidator implements ConstraintValidator<ValidPhoneNumber, String> {
    private final PhoneNumberUtil phoneNumberUtil = PhoneNumberUtil.getInstance();

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return true;
        }

        if (!value.startsWith("+")) {
            return false;
        }

        try {
            PhoneNumber phoneNumber = phoneNumberUtil.parse(value, "ZZ");
            return phoneNumberUtil.isValidNumber(phoneNumber)
                    && phoneNumberUtil.format(phoneNumber, PhoneNumberUtil.PhoneNumberFormat.E164).equals(value);
        } catch (NumberParseException exception) {
            return false;
        }
    }
}
