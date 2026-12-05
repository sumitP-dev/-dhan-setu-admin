import { api } from '../../api/client';
import { compactParams, type Page } from '../../api/schemas';
import {
  paymentDetailSchema,
  paymentPageSchema,
  type Payment,
  type PaymentDetail,
  type PaymentListParams,
} from './schemas';

export async function fetchPayments(params: PaymentListParams): Promise<Page<Payment>> {
  const { data } = await api.get('/admin/payments', { params: compactParams({ ...params }) });
  return paymentPageSchema.parse(data);
}

export async function fetchPayment(paymentId: string): Promise<PaymentDetail> {
  const { data } = await api.get(`/admin/payments/${encodeURIComponent(paymentId)}`);
  return paymentDetailSchema.parse(data);
}
