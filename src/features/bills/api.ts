import { api } from '../../api/client';
import { compactParams, type Page } from '../../api/schemas';
import {
  billPaymentDetailSchema,
  billPaymentPageSchema,
  type BillPayment,
  type BillPaymentDetail,
  type BillPaymentListParams,
} from './schemas';

export async function fetchBillPayments(params: BillPaymentListParams): Promise<Page<BillPayment>> {
  const { data } = await api.get('/admin/bill-payments', { params: compactParams({ ...params }) });
  return billPaymentPageSchema.parse(data);
}

export async function fetchBillPayment(billPaymentId: string): Promise<BillPaymentDetail> {
  const { data } = await api.get(`/admin/bill-payments/${encodeURIComponent(billPaymentId)}`);
  return billPaymentDetailSchema.parse(data);
}

/** Check an unfinished bill payment with the gateway and the biller now. */
export async function recheckBillPayment(billPaymentId: string): Promise<BillPaymentDetail> {
  const { data } = await api.post(
    `/admin/bill-payments/${encodeURIComponent(billPaymentId)}/recheck`,
  );
  return billPaymentDetailSchema.parse(data);
}
