import { Anchor, Group, Stack, Table, Text } from '@mantine/core';
import { Link, useNavigate } from 'react-router';

import { KycStatusBadge, PaymentStatusBadge } from '../../../components/StatusBadge';
import {
  NETWORK_LABELS,
  PAYMENT_METHOD_LABELS,
  formatDateTime,
  formatPaise,
} from '../../../utils/format';
import type { Payment } from '../schemas';

/** "Visa •••• 4242", "UPI · asha@okhdfcbank", or just the method. */
function paidWith(payment: Payment): string {
  if (payment.method === 'upi' && payment.payer_vpa) {
    return `UPI · ${payment.payer_vpa}`;
  }
  if (payment.card) {
    return `${NETWORK_LABELS[payment.card.network]} •••• ${payment.card.last4}`;
  }
  return PAYMENT_METHOD_LABELS[payment.method];
}

/** Payments, newest first. Leave out the owner column on a user's own page. */
export function PaymentsTable({
  payments,
  showOwner = true,
}: {
  payments: Payment[];
  showOwner?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <Table.ScrollContainer minWidth={showOwner ? 900 : 680}>
      <Table verticalSpacing="sm" highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th ta="right">Amount</Table.Th>
            <Table.Th>Payment</Table.Th>
            {showOwner && <Table.Th>Paid by</Table.Th>}
            <Table.Th>Status</Table.Th>
            <Table.Th>Created</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {payments.map(payment => (
            <Table.Tr
              key={payment.id}
              style={{ cursor: 'pointer' }}
              onClick={event => {
                // Links handle their own clicks (and ctrl/cmd-click for a new tab).
                if (!(event.target as HTMLElement).closest('a')) {
                  void navigate(`/payments/${payment.id}`);
                }
              }}
            >
              <Table.Td ta="right">
                <Anchor
                  component={Link}
                  to={`/payments/${payment.id}`}
                  fz="sm"
                  fw={600}
                  ff="monospace"
                  aria-label={`Payment of ${formatPaise(payment.amount_paise)}`}
                >
                  {formatPaise(payment.amount_paise)}
                </Anchor>
              </Table.Td>
              <Table.Td>
                <Stack gap={0}>
                  <Text fz="sm" fw={500} lineClamp={1}>
                    {payment.description ?? `${PAYMENT_METHOD_LABELS[payment.method]} payment`}
                  </Text>
                  <Text fz="xs" c="dimmed" lineClamp={1}>
                    {paidWith(payment)}
                    {payment.bill_payment_id ? ' · Bill payment' : ''}
                  </Text>
                </Stack>
              </Table.Td>
              {showOwner && (
                <Table.Td>
                  <Stack gap={2} align="flex-start">
                    <Anchor component={Link} to={`/users/${payment.owner.id}`} fz="sm" fw={500}>
                      {payment.owner.full_name}
                    </Anchor>
                    <Group gap={6} wrap="nowrap">
                      <Text fz="xs" c="dimmed">
                        {payment.owner.phone}
                      </Text>
                      <KycStatusBadge status={payment.owner.kyc_status} />
                    </Group>
                  </Stack>
                </Table.Td>
              )}
              <Table.Td>
                <PaymentStatusBadge status={payment.status} />
              </Table.Td>
              <Table.Td>
                <Text fz="sm">{formatDateTime(payment.created_at)}</Text>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
