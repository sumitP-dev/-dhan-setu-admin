import { z } from 'zod';

import {
  billCategorySchema,
  billPaymentStatusSchema,
  cardNetworkSchema,
  cardTypeSchema,
  kycStatusSchema,
  pageSchema,
  paymentMethodSchema,
  paymentStatusSchema,
  refundStatusSchema,
} from '../../api/schemas';

/** The card or UPI payment the user made for a bill. */
export const billPaymentPaymentSchema = z.object({
  id: z.string(),
  status: paymentStatusSchema,
  method: paymentMethodSchema,
  card: z
    .object({
      id: z.string(),
      last4: z.string(),
      network: cardNetworkSchema,
      card_type: cardTypeSchema,
      issuer: z.string().nullable(),
    })
    .nullable(),
  payer_vpa: z.string().nullable(),
  failure_code: z.string().nullable(),
  refund_status: refundStatusSchema.nullable(),
  gateway_order_id: z.string(),
  gateway_payment_id: z.string().nullable(),
  gateway_refund_id: z.string().nullable(),
  paid_at: z.string().nullable(),
});

/** A bill payment as admins see it. Amounts in integer paise. */
export const billPaymentSchema = z.object({
  id: z.string(),
  status: billPaymentStatusSchema,
  biller_id: z.string(),
  biller_name: z.string(),
  category: billCategorySchema,
  /** The account details the user entered, e.g. { account_id: '1234567890' }. */
  params: z.record(z.string(), z.string()),
  customer_name: z.string().nullable(),
  bill_number: z.string().nullable(),
  due_date: z.string().nullable(),
  amount_paise: z.number().int(),
  bbps_txn_ref: z.string().nullable(),
  failure_code: z.string().nullable(),
  /** What the user was told. */
  failure_message: z.string().nullable(),
  /** Still with the biller, or refused with the money not yet given back. */
  needs_attention: z.boolean(),
  created_at: z.string(),
  completed_at: z.string().nullable(),
  payment: billPaymentPaymentSchema,
  owner: z.object({
    id: z.string(),
    full_name: z.string(),
    phone: z.string(),
    kyc_status: kycStatusSchema,
  }),
});
export type BillPayment = z.infer<typeof billPaymentSchema>;

export const billPaymentPageSchema = pageSchema(billPaymentSchema);

export const billPaymentDetailSchema = billPaymentSchema.extend({
  sent_to_biller_at: z.string().nullable(),
  updated_at: z.string(),
  /** The bill as the biller sent it; null for recharges (billers that send no bill). */
  fetched_bill: z
    .object({
      id: z.string(),
      customer_name: z.string().nullable(),
      bill_number: z.string().nullable(),
      bill_date: z.string().nullable(),
      due_date: z.string().nullable(),
      amount_paise: z.number().int(),
      provider_reference: z.string(),
      fetched_at: z.string(),
      expires_at: z.string(),
    })
    .nullable(),
  /** Whether "Check now" can still change anything. */
  can_recheck: z.boolean(),
});
export type BillPaymentDetail = z.infer<typeof billPaymentDetailSchema>;

export interface BillPaymentListParams {
  q?: string;
  user_id?: string;
  status?: string;
  category?: string;
  needs_attention?: 'true';
  limit: number;
  offset: number;
}
