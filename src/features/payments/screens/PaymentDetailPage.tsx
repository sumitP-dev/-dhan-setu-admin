import { Anchor, EmptyState, Group, Paper, Stack, Text, Timeline, Title } from '@mantine/core';
import { IconArrowLeft, IconReceipt } from '@tabler/icons-react';
import { Link, useParams } from 'react-router';

import { toApiError } from '../../../api/errors';
import { DetailList } from '../../../components/DetailList';
import { ErrorPanel, LoadingPanel } from '../../../components/QueryState';
import { KycStatusBadge, PaymentStatusBadge } from '../../../components/StatusBadge';
import {
  CARD_TYPE_LABELS,
  NETWORK_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  REFUND_STATUS_LABELS,
  formatDateTime,
  formatPaise,
  paymentEventLabel,
} from '../../../utils/format';
import { usePayment } from '../hooks';
import type { PaymentDetail } from '../schemas';

function BackLink() {
  return (
    <Anchor component={Link} to="/payments" fz="sm" c="dimmed">
      <Group gap={4} wrap="nowrap">
        <IconArrowLeft size={14} stroke={1.5} />
        Payments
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

function History({ payment }: { payment: PaymentDetail }) {
  if (payment.events.length === 0) {
    return (
      <Text fz="sm" c="dimmed">
        No status changes recorded.
      </Text>
    );
  }
  return (
    <Timeline active={payment.events.length - 1} bulletSize={14} lineWidth={2}>
      {payment.events.map((event, index) => (
        <Timeline.Item
          key={`${event.created_at}-${index}`}
          title={
            <Text fz="sm" fw={500}>
              {event.from_status
                ? `${PAYMENT_STATUS_LABELS[event.from_status]} → ${
                    PAYMENT_STATUS_LABELS[event.to_status]
                  }`
                : PAYMENT_STATUS_LABELS[event.to_status]}
            </Text>
          }
        >
          <Text fz="xs" c="dimmed">
            {paymentEventLabel(event.reason)} · {formatDateTime(event.created_at)}
          </Text>
          {event.gateway_payment_id && (
            <Text fz="xs" c="dimmed" ff="monospace">
              {event.gateway_payment_id}
            </Text>
          )}
        </Timeline.Item>
      ))}
    </Timeline>
  );
}

export function PaymentDetailPage() {
  const { paymentId = '' } = useParams();
  const payment = usePayment(paymentId);

  if (payment.isPending) {
    return <LoadingPanel />;
  }
  if (payment.isError) {
    const error = toApiError(payment.error);
    // A malformed id (422) means the same as an unknown one.
    if (error.status === 404 || error.status === 422) {
      return (
        <Stack gap="md">
          <BackLink />
          <Paper p="xl" radius="md">
            <EmptyState
              icon={<IconReceipt size={28} stroke={1.5} />}
              title="Payment not found"
              description="This payment doesn’t exist, or the link is wrong."
            />
          </Paper>
        </Stack>
      );
    }
    return <ErrorPanel error={payment.error} onRetry={() => void payment.refetch()} />;
  }

  const data = payment.data;
  const { card, owner } = data;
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
              {data.description ?? `${PAYMENT_METHOD_LABELS[data.method]} payment`}
            </Text>
          </Stack>
          <PaymentStatusBadge status={data.status} />
        </Group>
      </Stack>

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
            { label: 'Method', value: PAYMENT_METHOD_LABELS[data.method] },
            data.method === 'upi'
              ? {
                  label: 'Payer UPI ID',
                  value: data.payer_vpa ? <Mono>{data.payer_vpa}</Mono> : null,
                }
              : {
                  label: 'Card',
                  value: card
                    ? `${NETWORK_LABELS[card.network]} ${CARD_TYPE_LABELS[card.card_type]} •••• ${
                        card.last4
                      }${card.issuer ? ` · ${card.issuer}` : ''}`
                    : null,
                },
            { label: 'Created', value: formatDateTime(data.created_at) },
            { label: 'Paid', value: data.paid_at ? formatDateTime(data.paid_at) : null },
            ...(data.failure_code
              ? [{ label: 'Why it failed', value: data.failure_message ?? data.failure_code }]
              : []),
            ...(data.refund_status
              ? [{ label: 'Refund', value: REFUND_STATUS_LABELS[data.refund_status] }]
              : []),
            { label: 'Last updated', value: formatDateTime(data.updated_at) },
            ...(data.bill_payment_id
              ? [
                  {
                    label: 'Paid for',
                    value: (
                      <Anchor
                        component={Link}
                        to={`/bill-payments/${data.bill_payment_id}`}
                        fz="sm"
                      >
                        A bill payment
                      </Anchor>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </Paper>

      <Paper radius="md" p="lg">
        <Title order={3} fz="h5" mb="md">
          Gateway references
        </Title>
        <DetailList
          cols={2}
          items={[
            { label: 'Payment ID', value: <Mono>{data.id}</Mono> },
            { label: 'Gateway order ID', value: <Mono>{data.gateway_order_id}</Mono> },
            { label: 'Gateway payment ID', value: <Mono>{data.gateway_payment_id}</Mono> },
            { label: 'Gateway refund ID', value: <Mono>{data.gateway_refund_id}</Mono> },
          ]}
        />
      </Paper>

      <Paper radius="md" p="lg">
        <Title order={3} fz="h5" mb="md">
          Status history
        </Title>
        <History payment={data} />
      </Paper>
    </Stack>
  );
}
