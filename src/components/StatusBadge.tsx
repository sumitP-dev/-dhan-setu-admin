import { Badge } from '@mantine/core';

import type {
  BillPaymentStatus,
  CardStatus,
  KycStatus,
  PaymentStatus,
  UserStatus,
} from '../api/schemas';
import {
  BILL_STATUS_LABELS,
  KYC_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  USER_STATUS_LABELS,
} from '../utils/format';

// Colour only where it carries meaning; everything else stays grey.
const KYC_COLORS: Record<KycStatus, string> = {
  not_submitted: 'gray',
  in_progress: 'gray',
  pending_review: 'yellow',
  verified: 'teal',
  rejected: 'red',
};

const USER_COLORS: Record<UserStatus, string> = {
  pending_verification: 'gray',
  active: 'teal',
  blocked: 'red',
};

export function KycStatusBadge({ status }: { status: KycStatus }) {
  return (
    <Badge variant="light" color={KYC_COLORS[status]} radius="sm" tt="none" fw={500}>
      {KYC_STATUS_LABELS[status]}
    </Badge>
  );
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return (
    <Badge variant="light" color={USER_COLORS[status]} radius="sm" tt="none" fw={500}>
      {USER_STATUS_LABELS[status]}
    </Badge>
  );
}

export function CardStatusBadge({ status }: { status: CardStatus }) {
  return (
    <Badge
      variant="light"
      color={status === 'active' ? 'teal' : 'gray'}
      radius="sm"
      tt="none"
      fw={500}
    >
      {status === 'active' ? 'Active' : 'Removed'}
    </Badge>
  );
}

const PAYMENT_COLORS: Record<PaymentStatus, string> = {
  created: 'gray',
  pending: 'yellow',
  success: 'teal',
  failed: 'red',
  refunded: 'blue',
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge variant="light" color={PAYMENT_COLORS[status]} radius="sm" tt="none" fw={500}>
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

const BILL_COLORS: Record<BillPaymentStatus, string> = {
  awaiting_payment: 'gray',
  processing: 'yellow',
  success: 'teal',
  failed: 'red',
};

export function BillPaymentStatusBadge({ status }: { status: BillPaymentStatus }) {
  return (
    <Badge variant="light" color={BILL_COLORS[status]} radius="sm" tt="none" fw={500}>
      {BILL_STATUS_LABELS[status]}
    </Badge>
  );
}

/** For bill payments someone should look at. */
export function NeedsAttentionBadge() {
  return (
    <Badge variant="outline" color="orange" radius="sm" tt="none" fw={500}>
      Needs attention
    </Badge>
  );
}
