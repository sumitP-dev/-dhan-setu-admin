import { vi } from 'vitest';

import * as billsApi from '../features/bills/api';
import type { BillPayment, BillPaymentDetail } from '../features/bills/schemas';
import * as cardsApi from '../features/cards/api';
import type { CardWithOwner } from '../features/cards/schemas';
import * as kycApi from '../features/kyc/api';
import * as paymentsApi from '../features/payments/api';
import type { Payment, PaymentDetail } from '../features/payments/schemas';
import type { QueueItem, ReviewDetail } from '../features/kyc/schemas';
import * as usersApi from '../features/users/api';
import type { UserDetail, UserItem } from '../features/users/schemas';

export const USER: UserItem = {
  id: 'u1',
  full_name: 'Vinit Sharma',
  email: 'vinit@example.com',
  phone: '+919876543210',
  role: 'customer',
  status: 'active',
  kyc_status: 'pending_review',
  active_cards: 1,
  created_at: '2026-11-01T10:00:00Z',
  last_login_at: '2026-11-12T09:30:00Z',
};

export const USER_DETAIL: UserDetail = {
  ...USER,
  kyc: {
    status: 'pending_review',
    submitted_at: '2026-11-12T09:00:00Z',
    decided_at: null,
    decided_by: null,
    rejection_reason: null,
    rejection_note: null,
  },
  cards: [
    {
      id: 'c1',
      last4: '4242',
      network: 'visa',
      card_type: 'credit',
      issuer: 'HDFC Bank',
      expiry_month: 8,
      expiry_year: 2029,
      expired: false,
      is_default: true,
      status: 'active',
      created_at: '2026-11-05T10:00:00Z',
      removed_at: null,
    },
    {
      id: 'c2',
      last4: '7070',
      network: 'rupay',
      card_type: 'debit',
      issuer: null,
      expiry_month: 1,
      expiry_year: 2025,
      expired: true,
      is_default: false,
      status: 'removed',
      created_at: '2026-11-02T10:00:00Z',
      removed_at: '2026-11-03T10:00:00Z',
    },
  ],
};

export const CARD: CardWithOwner = {
  ...USER_DETAIL.cards[0]!,
  owner: { id: 'u1', full_name: 'Vinit Sharma', phone: '+919876543210', kyc_status: 'verified' },
};

export const QUEUE_ITEM: QueueItem = {
  user_id: 'u1',
  full_name: 'Vinit Sharma',
  phone: '+919876543210',
  kyc_status: 'pending_review',
  submitted_at: '2026-11-12T09:00:00Z',
  aadhaar: 'XXXX XXXX 1234',
  pan: 'ABCXX1234F',
  selfie_match_score: 92.4,
};

export const REVIEW: ReviewDetail = {
  account: {
    id: 'u1',
    full_name: 'Vinit Sharma',
    email: 'vinit@example.com',
    phone: '+919876543210',
    created_at: '2026-11-01T10:00:00Z',
  },
  kyc_status: 'pending_review',
  submitted_at: '2026-11-12T09:00:00Z',
  details: {
    name: 'VINIT SHARMA',
    date_of_birth: '1994-05-17',
    birth_year: 1994,
    gender: 'M',
    address: '12 MG Road, Pune',
    aadhaar: 'XXXX XXXX 1234',
    pan: 'ABCXX1234F',
    pan_verified: true,
    pan_issue: null,
    pan_issue_message: null,
    selfie_verified: true,
    fetched_at: '2026-11-12T08:50:00Z',
  },
  account_name_matches: true,
  pan_source: 'digilocker',
  selfie: {
    is_live: true,
    match_score: 92.4,
    min_match_score: 80,
    completed_at: '2026-11-12T08:55:00Z',
  },
  can_decide: true,
  events: [
    {
      from_status: 'not_submitted',
      to_status: 'in_progress',
      reason: 'digilocker_completed',
      note: null,
      actor_id: null,
      created_at: '2026-11-12T08:50:00Z',
    },
    {
      from_status: 'in_progress',
      to_status: 'pending_review',
      reason: 'submitted',
      note: null,
      actor_id: null,
      created_at: '2026-11-12T09:00:00Z',
    },
  ],
};

export const PAYMENT: Payment = {
  id: 'p1',
  status: 'success',
  amount_paise: 125050,
  currency: 'INR',
  method: 'card',
  description: 'Rent share',
  card: { id: 'c1', last4: '4242', network: 'visa', card_type: 'credit', issuer: 'HDFC Bank' },
  payer_vpa: null,
  failure_code: null,
  failure_message: null,
  refund_status: null,
  gateway_order_id: 'order_ABCDEFGH123456',
  gateway_payment_id: 'pay_ABCDEFGH123456',
  created_at: '2026-12-06T09:00:00Z',
  paid_at: '2026-12-06T09:01:00Z',
  owner: { id: 'u1', full_name: 'Vinit Sharma', phone: '+919876543210', kyc_status: 'verified' },
  bill_payment_id: null,
};

export const PAYMENT_DETAIL: PaymentDetail = {
  ...PAYMENT,
  gateway_refund_id: null,
  updated_at: '2026-12-06T09:01:00Z',
  events: [
    {
      from_status: null,
      to_status: 'created',
      reason: 'order_created',
      gateway_payment_id: null,
      created_at: '2026-12-06T09:00:00Z',
    },
    {
      from_status: 'created',
      to_status: 'pending',
      reason: 'checkout_verified',
      gateway_payment_id: 'pay_ABCDEFGH123456',
      created_at: '2026-12-06T09:01:00Z',
    },
    {
      from_status: 'pending',
      to_status: 'success',
      reason: 'checkout_verified',
      gateway_payment_id: 'pay_ABCDEFGH123456',
      created_at: '2026-12-06T09:01:00Z',
    },
  ],
};

export const BILL: BillPayment = {
  id: 'bp1',
  status: 'success',
  biller_id: 'TESTELEC00KA01',
  biller_name: 'Karnataka Power (Test)',
  category: 'electricity',
  params: { account_id: '1234567890' },
  customer_name: 'Test Customer',
  bill_number: 'B0928883498',
  due_date: '2026-12-18',
  amount_paise: 103498,
  bbps_txn_ref: 'TEST6AF8BD9A1DBF407F',
  failure_code: null,
  failure_message: null,
  needs_attention: false,
  created_at: '2026-12-08T10:00:00Z',
  completed_at: '2026-12-08T10:01:00Z',
  payment: {
    id: 'p9',
    status: 'success',
    method: 'upi',
    card: null,
    payer_vpa: 'vinit@okhdfcbank',
    failure_code: null,
    refund_status: null,
    gateway_order_id: 'order_BILLBILL123456',
    gateway_payment_id: 'pay_BILLBILL123456',
    gateway_refund_id: null,
    paid_at: '2026-12-08T10:00:30Z',
  },
  owner: { id: 'u1', full_name: 'Vinit Sharma', phone: '+919876543210', kyc_status: 'verified' },
};

export const BILL_DETAIL: BillPaymentDetail = {
  ...BILL,
  sent_to_biller_at: '2026-12-08T10:00:40Z',
  updated_at: '2026-12-08T10:01:00Z',
  fetched_bill: {
    id: 'bf1',
    customer_name: 'Test Customer',
    bill_number: 'B0928883498',
    bill_date: '2026-12-03',
    due_date: '2026-12-18',
    amount_paise: 103498,
    provider_reference: 'FETCH123',
    fetched_at: '2026-12-08T09:59:00Z',
    expires_at: '2026-12-08T10:59:00Z',
  },
  can_recheck: false,
};

const page = <T>(items: T[]) => ({ items, total: items.length, limit: 25, offset: 0 });

/** Stubs every admin API call with sample data; tests override what they need. */
export function mockAdminApi() {
  return {
    fetchUsers: vi.spyOn(usersApi, 'fetchUsers').mockResolvedValue(page([USER])),
    fetchUser: vi.spyOn(usersApi, 'fetchUser').mockResolvedValue(USER_DETAIL),
    fetchCards: vi.spyOn(cardsApi, 'fetchCards').mockResolvedValue(page([CARD])),
    fetchPayments: vi.spyOn(paymentsApi, 'fetchPayments').mockResolvedValue(page([PAYMENT])),
    fetchPayment: vi.spyOn(paymentsApi, 'fetchPayment').mockResolvedValue(PAYMENT_DETAIL),
    fetchBillPayments: vi.spyOn(billsApi, 'fetchBillPayments').mockResolvedValue(page([BILL])),
    fetchBillPayment: vi.spyOn(billsApi, 'fetchBillPayment').mockResolvedValue(BILL_DETAIL),
    recheckBillPayment: vi.spyOn(billsApi, 'recheckBillPayment'),
    fetchQueue: vi.spyOn(kycApi, 'fetchQueue').mockResolvedValue(page([QUEUE_ITEM])),
    fetchReview: vi.spyOn(kycApi, 'fetchReview').mockResolvedValue(REVIEW),
    approveKyc: vi.spyOn(kycApi, 'approveKyc'),
    rejectKyc: vi.spyOn(kycApi, 'rejectKyc'),
  };
}
