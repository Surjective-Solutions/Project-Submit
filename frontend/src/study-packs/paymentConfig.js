// Payment settings shown to students on the Study Packs page.
//
// BANK_ACCOUNTS are the accounts a student can pay into by bank transfer. Each `logo` is a file in public/images/banks/
// (replace the picture, keep the name); if a logo can't load, the card shows the bank's initials instead.
// referenceFor() is what the student writes in the bank's remarks box, so the payment can be matched to the pack.

export const BANK_ACCOUNTS = [
  {
    id: 'peoples',
    bank: 'People’s Bank',
    accountName: 'Syzygy Digitech Pvt Ltd.',
    accountNumber: '335100 1400 240 34',
    branch: 'Nugegoda City',
    logo: '/images/banks/peoples-bank.jpg',
  },
  {
    id: 'boc',
    bank: 'Bank of Ceylon',
    accountName: 'Syzygy Digitech Pvt Ltd.',
    accountNumber: '960 486 69',
    branch: 'Nugegoda',
    logo: '/images/banks/bank-of-ceylon.png',
  },
];

export const referenceFor = (pack) => `SP-${String(pack.id).replace(/^sp-/i, '').toUpperCase()}`;

export const SLIP_RULES = {
  types: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  maxBytes: 5 * 1024 * 1024,
};
