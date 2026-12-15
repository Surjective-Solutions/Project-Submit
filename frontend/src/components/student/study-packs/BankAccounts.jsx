'use client';

import { useState } from 'react';
import { BANK_ACCOUNTS } from '@/study-packs/paymentConfig';
import styles from './studentStudyPacks.module.css';

function initials(name) {
  return name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

// One bank account: the bank's logo on the left, its name and the account details beside it.
function BankAccountCard({ account }) {
  const [logoFailed, setLogoFailed] = useState(false);
  return (
    <li className={styles.bankCard}>
      <div className={styles.bankLogo}>
        {logoFailed ? (
          <span className={styles.bankInitials} aria-hidden="true">
            {initials(account.bank)}
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={account.logo} alt="" onError={() => setLogoFailed(true)} />
        )}
      </div>
      <div className={styles.bankInfo}>
        <h4 className={styles.bankName}>{account.bank}</h4>
        <p>Account Name: {account.accountName}</p>
        <p>Account No: {account.accountNumber}</p>
        <p>Branch: {account.branch}</p>
      </div>
    </li>
  );
}

export default function BankAccounts() {
  return (
    <ul className={styles.bankGrid} aria-label="Bank accounts you can pay into">
      {BANK_ACCOUNTS.map((account) => (
        <BankAccountCard key={account.id} account={account} />
      ))}
    </ul>
  );
}
