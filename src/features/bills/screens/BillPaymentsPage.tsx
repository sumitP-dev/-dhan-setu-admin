import { EmptyState, Paper } from '@mantine/core';
import { IconFileInvoice } from '@tabler/icons-react';

import { PAGE_SIZE } from '../../../api/schemas';
import { ListToolbar } from '../../../components/ListToolbar';
import { PageHeader } from '../../../components/PageHeader';
import { Pager } from '../../../components/Pager';
import { ErrorPanel, LoadingPanel } from '../../../components/QueryState';
import { useListParams } from '../../../hooks/useListParams';
import { BILL_CATEGORY_LABELS, BILL_STATUS_LABELS, selectOptions } from '../../../utils/format';
import { BillPaymentsTable } from '../components/BillPaymentsTable';
import { useBillPayments } from '../hooks';

const FILTERS = ['status', 'category', 'attention'] as const;

const ATTENTION_OPTIONS = [{ value: 'yes', label: 'Needs attention' }];

export function BillPaymentsPage() {
  const list = useListParams(FILTERS);
  const bills = useBillPayments({
    q: list.query || undefined,
    status: list.filters.status ?? undefined,
    category: list.filters.category ?? undefined,
    needs_attention: list.filters.attention === 'yes' ? 'true' : undefined,
    limit: PAGE_SIZE,
    offset: (list.page - 1) * PAGE_SIZE,
  });

  return (
    <>
      <PageHeader
        title="Bill payments"
        description="Bills users paid through Bharat BillPay (BBPS), including ones never paid."
      />
      <ListToolbar
        searchLabel="Search bill payments"
        searchPlaceholder="Name, phone, account, BBPS reference or ID"
        searchValue={list.searchInput}
        onSearch={list.setSearch}
        filters={[
          {
            name: 'status',
            label: 'Status',
            options: selectOptions(BILL_STATUS_LABELS),
            value: list.filters.status,
          },
          {
            name: 'category',
            label: 'Category',
            options: selectOptions(BILL_CATEGORY_LABELS),
            value: list.filters.category,
          },
          {
            name: 'attention',
            label: 'Attention',
            options: ATTENTION_OPTIONS,
            value: list.filters.attention,
          },
        ]}
        onFilter={(name, value) => list.setFilter(name as (typeof FILTERS)[number], value)}
        onClear={list.clear}
        hasFilters={list.hasFilters}
      />

      {bills.isPending ? (
        <LoadingPanel />
      ) : bills.isError ? (
        <ErrorPanel error={bills.error} onRetry={() => void bills.refetch()} />
      ) : bills.data.items.length === 0 ? (
        <Paper p="xl" radius="md">
          <EmptyState
            icon={<IconFileInvoice size={28} stroke={1.5} />}
            title={
              list.filters.attention === 'yes' && !list.query
                ? 'Nothing needs attention'
                : list.hasFilters
                  ? 'No matching bill payments'
                  : 'No bill payments yet'
            }
            description={
              list.filters.attention === 'yes' && !list.query
                ? 'Every bill payment has been paid to the biller, or refunded.'
                : list.hasFilters
                  ? 'Try a different search or clear the filters.'
                  : 'Bill payments appear here once users pay bills in the app.'
            }
          />
        </Paper>
      ) : (
        <>
          <Paper radius="md" style={{ opacity: bills.isPlaceholderData ? 0.6 : 1 }}>
            <BillPaymentsTable bills={bills.data.items} />
          </Paper>
          <Pager
            page={list.page}
            pageSize={PAGE_SIZE}
            total={bills.data.total}
            onChange={list.setPage}
          />
        </>
      )}
    </>
  );
}
