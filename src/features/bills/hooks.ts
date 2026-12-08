import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { toApiError } from '../../api/errors';
import { fetchBillPayment, fetchBillPayments, recheckBillPayment } from './api';
import type { BillPaymentListParams } from './schemas';

// Searches and views are audited: refetch on navigation, not on window focus.

export function useBillPayments(params: BillPaymentListParams) {
  return useQuery({
    queryKey: ['admin', 'bill-payments', params],
    queryFn: () => fetchBillPayments(params),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
}

export function useBillPayment(billPaymentId: string) {
  return useQuery({
    queryKey: ['admin', 'bill-payment', billPaymentId],
    queryFn: () => fetchBillPayment(billPaymentId),
    refetchOnWindowFocus: false,
  });
}

/** How many bill payments need someone to look at them (for the sidebar). */
export function useBillsNeedingAttention() {
  return useQuery({
    queryKey: ['admin', 'bill-payments', 'attention-count'],
    queryFn: () => fetchBillPayments({ needs_attention: 'true', limit: 1, offset: 0 }),
    select: page => page.total,
    staleTime: 60_000,
  });
}

export function useRecheckBillPayment(billPaymentId: string) {
  const queryClient = useQueryClient();
  const refreshLists = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'bill-payments'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'payment'] });
  };
  return useMutation({
    mutationFn: () => recheckBillPayment(billPaymentId),
    onSuccess: detail => {
      queryClient.setQueryData(['admin', 'bill-payment', billPaymentId], detail);
      refreshLists();
    },
    onError: error => {
      // Already final (someone else checked, or the user's app did): show it as it is now.
      if (toApiError(error).status === 409) {
        void queryClient.invalidateQueries({ queryKey: ['admin', 'bill-payment', billPaymentId] });
        refreshLists();
      }
    },
  });
}
