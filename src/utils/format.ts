import type {
  BillCategory,
  BillPaymentStatus,
  CardNetwork,
  CardType,
  KycStatus,
  PaymentMethod,
  PaymentStatus,
  RefundStatus,
  RejectionReason,
  UserRole,
  UserStatus,
} from '../api/schemas';

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' });
const dateTimeFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function formatDate(value: string | null | undefined): string {
  return value ? dateFormat.format(new Date(value)) : '—';
}

export function formatDateTime(value: string | null | undefined): string {
  return value ? dateTimeFormat.format(new Date(value)) : '—';
}

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

/** Integer paise to rupees: 125050 -> "₹1,250.50". */
export function formatPaise(paise: number): string {
  return inr.format(paise / 100);
}

export function formatExpiry(month: number, year: number): string {
  return `${String(month).padStart(2, '0')}/${String(year % 100).padStart(2, '0')}`;
}

export const KYC_STATUS_LABELS: Record<KycStatus, string> = {
  not_submitted: 'Not submitted',
  in_progress: 'In progress',
  pending_review: 'Pending approval',
  verified: 'Verified',
  rejected: 'Rejected',
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  pending_verification: 'Mobile not verified',
  active: 'Active',
  blocked: 'Blocked',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Customer',
  merchant: 'Merchant',
  admin: 'Admin',
};

export const NETWORK_LABELS: Record<CardNetwork, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  rupay: 'RuPay',
  amex: 'American Express',
  diners: 'Diners Club',
  maestro: 'Maestro',
  jcb: 'JCB',
  unknown: 'Unknown',
};

export const CARD_TYPE_LABELS: Record<CardType, string> = {
  credit: 'Credit',
  debit: 'Debit',
  prepaid: 'Prepaid',
  unknown: 'Unknown',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  created: 'Not completed',
  pending: 'Processing',
  success: 'Successful',
  failed: 'Failed',
  refunded: 'Refunded',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: 'Card',
  upi: 'UPI',
  bbps: 'Bill payment',
};

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  pending: 'Pending',
  requested: 'Requested',
  processed: 'Refunded',
  failed: 'Refund failed',
};

/** Why a payment's status changed (payment_events.reason). */
const PAYMENT_EVENT_LABELS: Record<string, string> = {
  order_created: 'Order created',
  checkout_verified: 'Checkout result verified',
  gateway_sync: 'Checked with the gateway',
  card_not_allowed: 'Paid with a card that wasn’t chosen (refunded)',
  method_not_allowed: 'Paid by card for a UPI payment (refunded)',
  payment_expired: 'Not paid in time',
  refunded_at_gateway: 'Refunded at the gateway',
  biller_declined: 'Biller refused the bill (refunded)',
  bill_already_paid: 'Bill was already paid (refunded)',
};

export function paymentEventLabel(reason: string): string {
  return PAYMENT_EVENT_LABELS[reason] ?? reason;
}

export const BILL_STATUS_LABELS: Record<BillPaymentStatus, string> = {
  awaiting_payment: 'Not paid',
  processing: 'With the biller',
  success: 'Paid to biller',
  failed: 'Failed',
};

export const BILL_CATEGORY_LABELS: Record<BillCategory, string> = {
  electricity: 'Electricity',
  mobile_postpaid: 'Mobile postpaid',
  broadband: 'Broadband',
  dth: 'DTH',
  gas: 'Piped gas',
  water: 'Water',
};

/** Why a bill payment failed (bill_payments.failure_code), as admins see it. */
const BILL_FAILURE_LABELS: Record<string, string> = {
  payment_failed: 'The user’s payment didn’t go through (no money taken)',
  biller_declined: 'The biller refused the payment (the user is refunded)',
  bill_already_paid: 'The bill was already paid by another payment (the user is refunded)',
};

export function billFailureLabel(code: string): string {
  return BILL_FAILURE_LABELS[code] ?? code;
}

/** "account_id" -> "Account id": a readable name for a biller's account detail. */
export function paramLabel(key: string): string {
  const words = key.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The account details as one line: "1234567890", or "a · b" for several. */
export function accountText(params: Record<string, string>): string {
  return Object.values(params).join(' · ');
}

/** How admins see each rejection reason. */
export const REJECTION_LABELS: Record<RejectionReason, string> = {
  name_mismatch: 'Name doesn’t match the account',
  photo_mismatch: 'Selfie doesn’t match the Aadhaar photo',
  document_issue: 'Problem with the documents',
  other: 'Other',
};

/** What the user is told for each reason (mirrors the backend). */
export const REJECTION_USER_MESSAGES: Record<RejectionReason, string> = {
  name_mismatch: 'The name on your documents doesn’t match your account. Start KYC again.',
  photo_mismatch:
    'Your selfie didn’t clearly match your Aadhaar photo. Start KYC again and take a clear selfie in good light.',
  document_issue: 'There was a problem with your documents. Start KYC again.',
  other: 'Your KYC couldn’t be approved. Start again, or contact support.',
};

export function rejectionLabel(reason: string | null | undefined): string {
  if (!reason) {
    return '—';
  }
  return reason in REJECTION_LABELS ? REJECTION_LABELS[reason as RejectionReason] : reason;
}

/** Options for a Select, from a label map. */
export function selectOptions<T extends string>(labels: Record<T, string>) {
  return (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }));
}
