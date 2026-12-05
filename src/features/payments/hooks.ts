import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchPayment, fetchPayments } from './api';
import type { PaymentListParams } from './schemas';

// Searches and payment views are audited: refetch on navigation, not on window focus.

export function usePayments(params: PaymentListParams) {
  return useQuery({
    queryKey: ['admin', 'payments', params],
    queryFn: () => fetchPayments(params),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
}

export function usePayment(paymentId: string) {
  return useQuery({
    queryKey: ['admin', 'payment', paymentId],
    queryFn: () => fetchPayment(paymentId),
    refetchOnWindowFocus: false,
  });
}
