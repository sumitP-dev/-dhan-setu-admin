import { z } from 'zod';

import {
  cardNetworkSchema,
  cardTypeSchema,
  kycStatusSchema,
  pageSchema,
  paymentMethodSchema,
  paymentStatusSchema,
  refundStatusSchema,
} from '../../api/schemas';

/** A payment as admins see it: amounts in integer paise, never card numbers or tokens. */
export const paymentSchema = z.object({
  id: z.string(),
  status: paymentStatusSchema,
  amount_paise: z.number().int(),
  currency: z.literal('INR'),
  method: paymentMethodSchema,
  description: z.string().nullable(),
  card: z
    .object({
      id: z.string(),
      last4: z.string(),
      network: cardNetworkSchema,
      card_type: cardTypeSchema,
      issuer: z.string().nullable(),
    })
    .nullable(),
  /** The UPI ID that paid, for UPI payments that went through (UPI apps may not report it). */
  payer_vpa: z.string().nullable(),
  failure_code: z.string().nullable(),
  failure_message: z.string().nullable(),
  refund_status: refundStatusSchema.nullable(),
  gateway_order_id: z.string(),
  gateway_payment_id: z.string().nullable(),
  created_at: z.string(),
  paid_at: z.string().nullable(),
  owner: z.object({
    id: z.string(),
    full_name: z.string(),
    phone: z.string(),
    kyc_status: kycStatusSchema,
  }),
  /** Set when the payment paid a bill: the bill payment's id. */
  bill_payment_id: z.string().nullable(),
});
export type Payment = z.infer<typeof paymentSchema>;

export const paymentPageSchema = pageSchema(paymentSchema);

export const paymentEventSchema = z.object({
  from_status: paymentStatusSchema.nullable(),
  to_status: paymentStatusSchema,
  reason: z.string(),
  gateway_payment_id: z.string().nullable(),
  created_at: z.string(),
});
export type PaymentEvent = z.infer<typeof paymentEventSchema>;

export const paymentDetailSchema = paymentSchema.extend({
  gateway_refund_id: z.string().nullable(),
  updated_at: z.string(),
  events: z.array(paymentEventSchema),
});
export type PaymentDetail = z.infer<typeof paymentDetailSchema>;

export interface PaymentListParams {
  q?: string;
  user_id?: string;
  status?: string;
  method?: string;
  limit: number;
  offset: number;
}
