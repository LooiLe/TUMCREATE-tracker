// TUMCREATE Progress — Institutional Authentication & Domain Configuration
// Email Code Verification & Institutional Access

/**
 * Whitelist of permitted email domains for Institutional Verification & Account Provisioning.
 * To enable additional partner institutions (e.g. NTU, NUS, TUM Munich, CREATE, SMU),
 * simply add their domain string to this array.
 */
export const ALLOWED_INSTITUTIONAL_DOMAINS: string[] = [
  'tum-create.edu.sg', // Primary TUMCREATE Research Staff & Fellow Domain
  'computing.smu.edu.sg',
  'tum.de',
  'mytum.de',
  'tum-asia.edu.sg',
  'ntu.edu.sg',
  'nus.edu.sg',
  'create.edu.sg'
];

/**
 * Extracts the domain portion from an email address (lowercase)
 */
export function extractEmailDomain(email: string): string {
  const parts = email.trim().toLowerCase().split('@');
  return parts.length === 2 ? parts[1] : '';
}

/**
 * Validates whether an email belongs to an authorized institutional domain
 */
export function isAllowedInstitutionalEmail(email: string): boolean {
  const domain = extractEmailDomain(email);
  return ALLOWED_INSTITUTIONAL_DOMAINS.includes(domain);
}

/**
 * Generates a random 6-digit email verification code
 */
export function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
