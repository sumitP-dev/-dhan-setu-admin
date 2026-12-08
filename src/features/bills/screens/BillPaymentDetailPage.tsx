import {
  Alert,
  Anchor,
  Button,
  EmptyState,
  Group,
  Paper,
  Stack,
  Text,
  Timeline,
  Title,
} from '@mantine/core';
import { IconArrowLeft, IconFileInvoice, IconRefresh } from '@tabler/icons-react';
import { Link, useParams } from 'react-router';

import { toApiError } from '../../../api/errors';
import { DetailList } from '../../../components/DetailList';
import { ErrorPanel, LoadingPanel } from '../../../components/QueryState';
import {
  BillPaymentStatusBadge,
  KycStatusBadge,
  NeedsAttentionBadge,
  PaymentStatusBadge,
} from '../../../components/StatusBadge';
import {
  BILL_CATEGORY_LABELS,
  BILL_STATUS_LABELS,
  CARD_TYPE_LABELS,
  NETWORK_LABELS,
  PAYMENT_METHOD_LABELS,
  REFUND_STATUS_LABELS,
  billFailureLabel,
  formatDate,
  formatDateTime,
  formatPaise,
  paramLabel,
} from '../../../utils/format';
import { useBillPayment, useRecheckBillPayment } from '../hooks';
import type { BillPaymentDetail } from '../schemas';

function BackLink() {
  return (
    <Anchor component={Link} to="/bill-payments" fz="sm" c="dimmed">
      <Group gap={4} wrap="nowrap">
        <IconArrowLeft size={14} stroke={1.5} />
        Bill payments
      </Group>
    </Anchor>
  );
}

function Mono({ children }: { children: string | null }) {
  return children ? (
    <Text fz="xs" ff="monospace" style={{ wordBreak: 'break-all' }}>
      {children}
    </Text>
  ) : null;
}

/** What is going on, for bill payments someone should look at. */
function attentionText(bill: BillPaymentDetail): string | null {
  if (bill.status === 'processing') {
    return 'The user has paid, but the biller hasn’t confirmed it yet (the bill payments provider may have been unreachable). “Check now” asks the biller again, and pays them only if they never received it.';
  }
  if (bill.status === 'failed' && bill.payment.status === 'success') {
    const refund = bill.payment.refund_status;
    if (refund === 'requested') {
      return 'The bill failed and the refund was requested at the payment gateway, but it hasn’t confirmed it yet. “Check now” asks the gateway how it went.';
    }
    if (refund === 'failed') {
      return 'The bill failed and the gateway refused the refund. “Check now” tries the refund again.';
    }
    return 'The bill failed, but the user’s refund hasn’t gone through (the payment gateway may have been unreachable). “Check now” asks the gateway first, then refunds only if no refund was made.';
  }
  return null;
}

function RecheckPanel({ bill }: { bill: BillPaymentDetail }) {
  const recheck = useRecheckBillPayment(bill.id);
  const attention = attentionText(bill);
  const error = recheck.isError ? toApiError(recheck.error) : null;
  return (
    <Stack gap="sm">
      {attention && (
        <Alert color="orange" title="Needs attention" role="alert">
          {attention}
        </Alert>
      )}
      {!attention && (
        <Text fz="sm" c="dimmed">
          {bill.status === 'awaiting_payment'
            ? 'The user hasn’t finished paying. If they paid but closed the app before it confirmed, “Check now” finds the payment and pays the biller.'
            : 'The user’s payment failed. If they paid again on the same order, “Check now” finds it and pays the biller.'}
        </Text>
      )}
      <Group>
        <Button
          leftSection={<IconRefresh size={16} stroke={1.5} />}
          loading={recheck.isPending}
          onClick={() => recheck.mutate()}
        >
          Check now
        </Button>
      </Group>
      {error && (
        <Alert color={error.status === 409 ? 'gray' : 'red'} role="alert">
          {error.status === 409
            ? 'This bill payment is already final. Showing it as it is now.'
            : error.message}
        </Alert>
      )}
      {recheck.isSuccess && (
        <Alert color="gray" role="status">
          Checked just now: {BILL_STATUS_LABELS[recheck.data.status].toLowerCase()}
          {recheck.data.payment.refund_status
            ? `, refund ${REFUND_STATUS_LABELS[recheck.data.payment.refund_status].toLowerCase()}`
            : ''}
          .
        </Alert>
      )}
    </Stack>
  );
}

function History({ bill }: { bill: BillPaymentDetail }) {
  const steps: { title: string; at: string }[] = [
    { title: 'Started', at: bill.created_at },
    ...(bill.payment.paid_at ? [{ title: 'User paid', at: bill.payment.paid_at }] : []),
    ...(bill.sent_to_biller_at
      ? [{ title: 'Sent to the biller', at: bill.sent_to_biller_at }]
      : []),
    ...(bill.completed_at
      ? [
          {
            title: bill.status === 'success' ? 'Biller confirmed' : 'Failed',
            at: bill.completed_at,
          },
        ]
      : []),
  ];
  return (
    <Timeline active={steps.length - 1} bulletSize={14} lineWidth={2}>
      {steps.map(step => (
        <Timeline.Item
          key={step.title}
          title={
            <Text fz="sm" fw={500}>
              {step.title}
            </Text>
          }
        >
          <Text fz="xs" c="dimmed">
            {formatDateTime(step.at)}
          </Text>
        </Timeline.Item>
      ))}
    </Timeline>
  );
}

export function BillPaymentDetailPage() {
  const { billPaymentId = '' } = useParams();
  const bill = useBillPayment(billPaymentId);

  if (bill.isPending) {
    return <LoadingPanel />;
  }
  if (bill.isError) {
    const error = toApiError(bill.error);
    // A malformed id (422) means the same as an unknown one.
    if (error.status === 404 || error.status === 422) {
      return (
        <Stack gap="md">
          <BackLink />
          <Paper p="xl" radius="md">
            <EmptyState
              icon={<IconFileInvoice size={28} stroke={1.5} />}
              title="Bill payment not found"
              description="This bill payment doesn’t exist, or the link is wrong."
            />
          </Paper>
        </Stack>
      );
    }
    return <ErrorPanel error={bill.error} onRetry={() => void bill.refetch()} />;
  }

  const data = bill.data;
  const { owner, payment, fetched_bill: fetched } = data;
  return (
    <Stack gap="lg">
      <Stack gap="xs">
        <BackLink />
        <Group justify="space-between" align="flex-end">
          <Stack gap={2}>
            <Title order={2} fz="h3">
              {formatPaise(data.amount_paise)}
            </Title>
            <Text c="dimmed" fz="sm">
              {data.biller_name} · {BILL_CATEGORY_LABELS[data.category]}
            </Text>
          </Stack>
          <Group gap="xs">
            {data.needs_attention && <NeedsAttentionBadge />}
            <BillPaymentStatusBadge status={data.status} />
          </Group>
        </Group>
      </Stack>

      {data.can_recheck && (
        <Paper radius="md" p="lg">
          <RecheckPanel bill={data} />
        </Paper>
      )}

      <Paper radius="md" p="lg">
        <DetailList
          cols={3}
          items={[
            {
              label: 'Paid by',
              value: (
                <Group gap={6} wrap="nowrap">
                  <Anchor component={Link} to={`/users/${owner.id}`} fz="sm">
                    {owner.full_name}
                  </Anchor>
                  <KycStatusBadge status={owner.kyc_status} />
                </Group>
              ),
            },
            { label: 'Phone', value: owner.phone },
            { label: 'Biller ID', value: <Mono>{data.biller_id}</Mono> },
            ...Object.entries(data.params).map(([key, value]) => ({
              label: paramLabel(key),
              value: <Mono>{value}</Mono>,
            })),
            { label: 'Customer name', value: data.customer_name },
            { label: 'Bill number', value: data.bill_number },
            { label: 'Due date', value: data.due_date ? formatDate(data.due_date) : null },
            { label: 'BBPS reference', value: <Mono>{data.bbps_txn_ref}</Mono> },
            ...(data.failure_code
              ? [
                  { label: 'Why it failed', value: billFailureLabel(data.failure_code) },
                  { label: 'The user was told', value: data.failure_message },
                ]
              : []),
            { label: 'Created', value: formatDateTime(data.created_at) },
            {
              label: 'Finished',
              value: data.completed_at ? formatDateTime(data.completed_at) : null,
            },
            { label: 'Last updated', value: formatDateTime(data.updated_at) },
            { label: 'Bill payment ID', value: <Mono>{data.id}</Mono> },
          ]}
        />
      </Paper>

      <Paper radius="md" p="lg">
        <Group justify="space-between" mb="md">
          <Title order={3} fz="h5">
            The user’s payment
          </Title>
          <Anchor component={Link} to={`/payments/${payment.id}`} fz="sm">
            Open payment
          </Anchor>
        </Group>
        <DetailList
          cols={3}
          items={[
            { label: 'Status', value: <PaymentStatusBadge status={payment.status} /> },
            { label: 'Method', value: PAYMENT_METHOD_LABELS[payment.method] },
            payment.method === 'upi'
              ? {
                  label: 'Payer UPI ID',
                  value: payment.payer_vpa ? <Mono>{payment.payer_vpa}</Mono> : null,
                }
              : {
                  label: 'Card',
                  value: payment.card
                    ? `${NETWORK_LABELS[payment.card.network]} ${
                        CARD_TYPE_LABELS[payment.card.card_type]
                      } •••• ${payment.card.last4}${
                        payment.card.issuer ? ` · ${payment.card.issuer}` : ''
                      }`
                    : null,
                },
            { label: 'Paid', value: payment.paid_at ? formatDateTime(payment.paid_at) : null },
            {
              label: 'Refund',
              value: payment.refund_status ? REFUND_STATUS_LABELS[payment.refund_status] : null,
            },
            { label: 'Payment ID', value: <Mono>{payment.id}</Mono> },
            { label: 'Gateway order ID', value: <Mono>{payment.gateway_order_id}</Mono> },
            { label: 'Gateway payment ID', value: <Mono>{payment.gateway_payment_id}</Mono> },
            { label: 'Gateway refund ID', value: <Mono>{payment.gateway_refund_id}</Mono> },
          ]}
        />
      </Paper>

      <Paper radius="md" p="lg">
        <Title order={3} fz="h5" mb="md">
          The bill the biller sent
        </Title>
        {fetched ? (
          <DetailList
            cols={3}
            items={[
              { label: 'Amount due', value: formatPaise(fetched.amount_paise) },
              { label: 'Customer name', value: fetched.customer_name },
              { label: 'Bill number', value: fetched.bill_number },
              {
                label: 'Bill date',
                value: fetched.bill_date ? formatDate(fetched.bill_date) : null,
              },
              { label: 'Due date', value: fetched.due_date ? formatDate(fetched.due_date) : null },
              { label: 'Fetched', value: formatDateTime(fetched.fetched_at) },
              { label: 'Payable until', value: formatDateTime(fetched.expires_at) },
              { label: 'Provider reference', value: <Mono>{fetched.provider_reference}</Mono> },
              { label: 'Bill ID', value: <Mono>{fetched.id}</Mono> },
            ]}
          />
        ) : (
          <Text fz="sm" c="dimmed">
            A recharge: this biller sends no bill, so the user chose the amount.
          </Text>
        )}
      </Paper>

      <Paper radius="md" p="lg">
        <Title order={3} fz="h5" mb="md">
          History
        </Title>
        <History bill={data} />
      </Paper>
    </Stack>
  );
}
