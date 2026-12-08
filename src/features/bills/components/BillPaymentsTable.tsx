import { Anchor, Group, Stack, Table, Text } from '@mantine/core';
import { Link, useNavigate } from 'react-router';

import {
  BillPaymentStatusBadge,
  KycStatusBadge,
  NeedsAttentionBadge,
} from '../../../components/StatusBadge';
import {
  BILL_CATEGORY_LABELS,
  NETWORK_LABELS,
  PAYMENT_METHOD_LABELS,
  accountText,
  formatDateTime,
  formatPaise,
} from '../../../utils/format';
import type { BillPayment } from '../schemas';

/** "UPI · asha@okhdfcbank", "Visa •••• 4242", or just the method. */
export function billPaidWith(bill: BillPayment): string {
  const { payment } = bill;
  if (payment.method === 'upi' && payment.payer_vpa) {
    return `UPI · ${payment.payer_vpa}`;
  }
  if (payment.card) {
    return `${NETWORK_LABELS[payment.card.network]} •••• ${payment.card.last4}`;
  }
  return PAYMENT_METHOD_LABELS[payment.method];
}

/** Bill payments, newest first. Leave out the owner column on a user's own page. */
export function BillPaymentsTable({
  bills,
  showOwner = true,
}: {
  bills: BillPayment[];
  showOwner?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <Table.ScrollContainer minWidth={showOwner ? 960 : 740}>
      <Table verticalSpacing="sm" highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th ta="right">Amount</Table.Th>
            <Table.Th>Biller</Table.Th>
            <Table.Th>Account</Table.Th>
            {showOwner && <Table.Th>Paid by</Table.Th>}
            <Table.Th>Status</Table.Th>
            <Table.Th>Created</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {bills.map(bill => (
            <Table.Tr
              key={bill.id}
              style={{ cursor: 'pointer' }}
              onClick={event => {
                // Links handle their own clicks (and ctrl/cmd-click for a new tab).
                if (!(event.target as HTMLElement).closest('a')) {
                  void navigate(`/bill-payments/${bill.id}`);
                }
              }}
            >
              <Table.Td ta="right">
                <Anchor
                  component={Link}
                  to={`/bill-payments/${bill.id}`}
                  fz="sm"
                  fw={600}
                  ff="monospace"
                  aria-label={`Bill payment of ${formatPaise(bill.amount_paise)}`}
                >
                  {formatPaise(bill.amount_paise)}
                </Anchor>
              </Table.Td>
              <Table.Td>
                <Stack gap={0}>
                  <Text fz="sm" fw={500} lineClamp={1}>
                    {bill.biller_name}
                  </Text>
                  <Text fz="xs" c="dimmed" lineClamp={1}>
                    {BILL_CATEGORY_LABELS[bill.category]} · {billPaidWith(bill)}
                  </Text>
                </Stack>
              </Table.Td>
              <Table.Td>
                <Text fz="sm" ff="monospace">
                  {accountText(bill.params)}
                </Text>
              </Table.Td>
              {showOwner && (
                <Table.Td>
                  <Stack gap={2} align="flex-start">
                    <Anchor component={Link} to={`/users/${bill.owner.id}`} fz="sm" fw={500}>
                      {bill.owner.full_name}
                    </Anchor>
                    <Group gap={6} wrap="nowrap">
                      <Text fz="xs" c="dimmed">
                        {bill.owner.phone}
                      </Text>
                      <KycStatusBadge status={bill.owner.kyc_status} />
                    </Group>
                  </Stack>
                </Table.Td>
              )}
              <Table.Td>
                <Group gap={6} wrap="nowrap">
                  <BillPaymentStatusBadge status={bill.status} />
                  {bill.needs_attention && <NeedsAttentionBadge />}
                </Group>
              </Table.Td>
              <Table.Td>
                <Text fz="sm">{formatDateTime(bill.created_at)}</Text>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
