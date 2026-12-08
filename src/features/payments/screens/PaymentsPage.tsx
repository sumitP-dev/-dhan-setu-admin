import { EmptyState, Paper } from '@mantine/core';
import { IconReceipt } from '@tabler/icons-react';

import { PAGE_SIZE } from '../../../api/schemas';
import { ListToolbar } from '../../../components/ListToolbar';
import { PageHeader } from '../../../components/PageHeader';
import { Pager } from '../../../components/Pager';
import { ErrorPanel, LoadingPanel } from '../../../components/QueryState';
import { useListParams } from '../../../hooks/useListParams';
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, selectOptions } from '../../../utils/format';
import { PaymentsTable } from '../components/PaymentsTable';
import { usePayments } from '../hooks';

const FILTERS = ['status', 'method'] as const;

export function PaymentsPage() {
  const list = useListParams(FILTERS);
  const payments = usePayments({
    q: list.query || undefined,
    status: list.filters.status ?? undefined,
    method: list.filters.method ?? undefined,
    limit: PAGE_SIZE,
    offset: (list.page - 1) * PAGE_SIZE,
  });

  return (
    <>
      <PageHeader
        title="Payments"
        description="Every payment users started, including ones never completed."
      />
      <ListToolbar
        searchLabel="Search payments"
        searchPlaceholder="Name, phone, UPI ID, payment or order ID"
        searchValue={list.searchInput}
        onSearch={list.setSearch}
        filters={[
          {
            name: 'status',
            label: 'Status',
            options: selectOptions(PAYMENT_STATUS_LABELS),
            value: list.filters.status,
          },
          {
            name: 'method',
            label: 'Method',
            options: selectOptions(PAYMENT_METHOD_LABELS),
            value: list.filters.method,
          },
        ]}
        onFilter={(name, value) => list.setFilter(name as (typeof FILTERS)[number], value)}
        onClear={list.clear}
        hasFilters={list.hasFilters}
      />

      {payments.isPending ? (
        <LoadingPanel />
      ) : payments.isError ? (
        <ErrorPanel error={payments.error} onRetry={() => void payments.refetch()} />
      ) : payments.data.items.length === 0 ? (
        <Paper p="xl" radius="md">
          <EmptyState
            icon={<IconReceipt size={28} stroke={1.5} />}
            title={list.hasFilters ? 'No matching payments' : 'No payments yet'}
            description={
              list.hasFilters
                ? 'Try a different search or clear the filters.'
                : 'Payments appear here once users pay in the app.'
            }
          />
        </Paper>
      ) : (
        <>
          <Paper radius="md" style={{ opacity: payments.isPlaceholderData ? 0.6 : 1 }}>
            <PaymentsTable payments={payments.data.items} />
          </Paper>
          <Pager
            page={list.page}
            pageSize={PAGE_SIZE}
            total={payments.data.total}
            onChange={list.setPage}
          />
        </>
      )}
    </>
  );
}
