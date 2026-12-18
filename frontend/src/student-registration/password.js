// Password rules for a new student account. The server must enforce exactly the same rules,
// because the page can be bypassed. Never log, store or put the password in a URL.

export const COMMON_PASSWORDS = ['password', '12345678', '123456789', 'qwerty', 'abc123', 'syzygy', '11111111', 'letmein'];

const STRONG_LENGTH = 12;

// The second argument (the student's details) is no longer used: the password is not checked against the name or the
// phone number any more. Callers can still pass it.
export function passwordRules(password) {
  const has = password.length > 0;
  const lower = password.toLowerCase();
  return [
    { id: 'length', label: 'At least 8 characters', met: password.length >= 8 },
    { id: 'upper', label: 'One uppercase letter (A–Z)', met: /[A-Z]/.test(password) },
    { id: 'lowercase', label: 'One lowercase letter (a–z)', met: /[a-z]/.test(password) },
    { id: 'number', label: 'One number (0–9)', met: /[0-9]/.test(password) },
    { id: 'special', label: 'One special character, e.g. ! @ # $ %', met: /[^A-Za-z0-9\s]/.test(password) },
    { id: 'common', label: 'Not a common password', met: has && !COMMON_PASSWORDS.some((word) => lower.includes(word)) },
  ];
}

export const STRENGTH_LEVELS = [
  { level: 0, label: 'Not set', color: '#dadfe9' },
  { level: 1, label: 'Weak', color: '#e5242b' },
  { level: 2, label: 'Fair', color: '#f6df33' },
  { level: 3, label: 'Good', color: '#08a5e1' },
  { level: 4, label: 'Strong', color: '#0b4f6e' },
];

export function passwordStrength(password, rules) {
  if (!password) return STRENGTH_LEVELS[0];
  const passed = rules.filter((rule) => rule.met).length;
  if (passed < rules.length) return passed <= rules.length - 3 ? STRENGTH_LEVELS[1] : STRENGTH_LEVELS[2]; // 3 or more unmet = Weak, 1-2 = Fair
  return password.length >= STRONG_LENGTH ? STRENGTH_LEVELS[4] : STRENGTH_LEVELS[3];
}

export function unmetCount(rules) {
  return rules.filter((rule) => !rule.met).length;
}

export function mismatchShown(password, confirm, submitted) {
  return confirm !== password && (confirm.length >= password.length || submitted);
}

export function passwordsMatch(password, confirm) {
  return confirm.length > 0 && confirm === password;
}
