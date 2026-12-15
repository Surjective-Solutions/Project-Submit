// Helpers for the card payment form: formatting what the student types, and checking it before it is sent.

export const onlyDigits = (value, max = 99) => String(value ?? '').replace(/\D/g, '').slice(0, max);

// 'Visa' | 'Mastercard' | 'Amex' | '' (unknown)
export function brandOf(digits) {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return '';
}

export const cardLength = (brand) => (brand === 'Amex' ? 15 : 16);
export const cvvLength = (brand) => (brand === 'Amex' ? 4 : 3);

// "4242424242424242" -> "4242 4242 4242 4242" (Amex: 4-6-5)
export function formatCardNumber(value) {
  const digits = onlyDigits(value, 19);
  const parts = brandOf(digits) === 'Amex' ? [4, 6, 5] : [4, 4, 4, 4, 3];
  const out = [];
  let at = 0;
  for (const size of parts) {
    if (at >= digits.length) break;
    out.push(digits.slice(at, at + size));
    at += size;
  }
  return out.join(' ');
}

// "1226" -> "12/26"; a first digit above 1 becomes "0" + digit, so "4" reads "04"
export function formatExpiry(value) {
  let digits = onlyDigits(value, 4);
  if (digits.length === 1 && digits > '1') digits = `0${digits}`;
  return digits.length < 3 ? digits : `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function luhnOk(digits) {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

// Returns { number, name, expiry, cvv } with a message for every field that is not right (missing keys are fine).
export function validateCard(values, now = new Date()) {
  const errors = {};
  const digits = onlyDigits(values.number, 19);
  const brand = brandOf(digits);
  if (digits.length < 13 || (brand && digits.length !== cardLength(brand)) || !luhnOk(digits)) {
    errors.number = 'Enter a valid card number.';
  }
  if (values.name.trim().length < 2) errors.name = 'Enter the name on the card.';

  const match = /^(\d{2})\/(\d{2})$/.exec(values.expiry);
  const month = match ? Number(match[1]) : 0;
  const year = match ? 2000 + Number(match[2]) : 0;
  if (!match || month < 1 || month > 12 || year > now.getFullYear() + 20) {
    errors.expiry = 'Enter the expiry date as MM/YY.';
  } else if (year * 12 + month < now.getFullYear() * 12 + now.getMonth() + 1) {
    errors.expiry = 'This card has expired.';
  }

  if (onlyDigits(values.cvv).length !== cvvLength(brand)) {
    errors.cvv = `Enter the ${cvvLength(brand)}-digit security code.`;
  }
  return errors;
}
