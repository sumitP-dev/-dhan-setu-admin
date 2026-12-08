import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { ApiError } from '../api/errors';
import type { BillPayment, BillPaymentDetail } from '../features/bills/schemas';
import { BILL, BILL_DETAIL, PAYMENT_DETAIL, mockAdminApi } from '../testing/adminApi';
import { renderApp, signedInState } from '../testing/renderWithProviders';

let api: ReturnType<typeof mockAdminApi>;

const page = <T,>(items: T[]) => ({ items, total: items.length, limit: 25, offset: 0 });

/** Paid by the user, but the biller hasn't answered: processing. */
const STUCK: BillPaymentDetail = {
  ...BILL_DETAIL,
  status: 'processing',
  bbps_txn_ref: null,
  completed_at: null,
  needs_attention: true,
  can_recheck: true,
};

/** Refused by the biller; the refund didn't go through. */
const REFUND_PENDING: BillPaymentDetail = {
  ...BILL_DETAIL,
  status: 'failed',
  bbps_txn_ref: null,
  failure_code: 'biller_declined',
  failure_message: "The biller didn't accept this payment. Your money is being refunded.",
  needs_attention: true,
  can_recheck: true,
  payment: { ...BILL_DETAIL.payment, refund_status: 'pending' },
};

beforeEach(() => {
  api = mockAdminApi();
  // Nothing needs attention unless a test says so.
  api.fetchBillPayments.mockImplementation(async params =>
    params.needs_attention ? page<BillPayment>([]) : page([BILL]),
  );
});

describe('bill payments list', () => {
  it('is in the sidebar', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/users', signedInState);
    await user.click(await screen.findByRole('link', { name: 'Bill payments' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/bill-payments'));
    expect(await screen.findByRole('heading', { name: 'Bill payments' })).toBeInTheDocument();
  });

  it('the sidebar says how many need attention', async () => {
    api.fetchBillPayments.mockImplementation(async params =>
      params.needs_attention ? { ...page([STUCK]), total: 3 } : page([BILL]),
    );
    renderApp('/users', signedInState);
    expect(await screen.findByLabelText('Bill payments needing attention')).toHaveTextContent('3');
    expect(api.fetchBillPayments).toHaveBeenCalledWith({
      needs_attention: 'true',
      limit: 1,
      offset: 0,
    });
  });

  it('lists bill payments with the biller, account, payer and status', async () => {
    renderApp('/bill-payments', signedInState);

    const row = (await screen.findByRole('link', { name: 'Bill payment of ₹1,034.98' })).closest(
      'tr',
    )!;
    expect(within(row).getByText('Karnataka Power (Test)')).toBeInTheDocument();
    expect(within(row).getByText('Electricity · UPI · vinit@okhdfcbank')).toBeInTheDocument();
    expect(within(row).getByText('1234567890')).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: 'Vinit Sharma' })).toHaveAttribute(
      'href',
      '/users/u1',
    );
    expect(within(row).getByText('Paid to biller')).toBeInTheDocument();
    expect(within(row).queryByText('Needs attention')).toBeNull();
    expect(api.fetchBillPayments).toHaveBeenCalledWith({ limit: 25, offset: 0 });
  });

  it('marks the ones that need attention', async () => {
    api.fetchBillPayments.mockResolvedValue(page([STUCK]));
    renderApp('/bill-payments', signedInState);
    const row = (await screen.findByText('Karnataka Power (Test)')).closest('tr')!;
    expect(within(row).getByText('With the biller')).toBeInTheDocument();
    expect(within(row).getByText('Needs attention')).toBeInTheDocument();
  });

  it('searches, and filters by status, category and attention', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/bill-payments', signedInState);
    await screen.findByText('Karnataka Power (Test)');

    await user.type(screen.getByLabelText('Search bill payments'), '1234567890');
    await waitFor(() =>
      expect(api.fetchBillPayments).toHaveBeenLastCalledWith({
        q: '1234567890',
        limit: 25,
        offset: 0,
      }),
    );

    await user.click(screen.getByPlaceholderText('Status'));
    await user.click(await screen.findByRole('option', { name: 'With the biller' }));
    await user.click(screen.getByPlaceholderText('Category'));
    await user.click(await screen.findByRole('option', { name: 'DTH' }));
    await user.click(screen.getByPlaceholderText('Attention'));
    await user.click(await screen.findByRole('option', { name: 'Needs attention' }));
    await waitFor(() =>
      expect(api.fetchBillPayments).toHaveBeenLastCalledWith({
        q: '1234567890',
        status: 'processing',
        category: 'dth',
        needs_attention: 'true',
        limit: 25,
        offset: 0,
      }),
    );
    expect(router.state.location.search).toBe(
      '?q=1234567890&status=processing&category=dth&attention=yes',
    );
  });

  it('says when nothing needs attention', async () => {
    renderApp('/bill-payments?attention=yes', signedInState);
    expect(await screen.findByText('Nothing needs attention')).toBeInTheDocument();
  });

  it('says when nothing matches', async () => {
    api.fetchBillPayments.mockResolvedValue(page<BillPayment>([]));
    renderApp('/bill-payments?status=failed', signedInState);
    expect(await screen.findByText('No matching bill payments')).toBeInTheDocument();
  });

  it('shows the server’s message when the list fails, with a retry', async () => {
    // A 4xx isn't retried automatically, so the message shows at once.
    api.fetchBillPayments.mockRejectedValueOnce(
      new ApiError(400, 'bad_request', 'Search is too long', null),
    );
    const user = userEvent.setup();
    renderApp('/bill-payments', signedInState);

    expect(await screen.findByRole('alert')).toHaveTextContent('Search is too long');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Karnataka Power (Test)')).toBeInTheDocument();
  });
});

describe('one bill payment', () => {
  it('a row opens it, with the bill, the user’s payment and its history', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/bill-payments', signedInState);

    await user.click(await screen.findByText('Karnataka Power (Test)'));

    await waitFor(() => expect(router.state.location.pathname).toBe('/bill-payments/bp1'));
    expect(await screen.findByRole('heading', { name: '₹1,034.98' })).toBeInTheDocument();
    expect(api.fetchBillPayment).toHaveBeenCalledWith('bp1');
    expect(screen.getByText('Karnataka Power (Test) · Electricity')).toBeInTheDocument();
    expect(screen.getByText('Account id')).toBeInTheDocument();
    expect(screen.getByText('TEST6AF8BD9A1DBF407F')).toBeInTheDocument();
    expect(screen.getByText('vinit@okhdfcbank')).toBeInTheDocument();
    expect(screen.getByText('order_BILLBILL123456')).toBeInTheDocument();
    expect(screen.getByText('FETCH123')).toBeInTheDocument();
    expect(screen.getByText('Sent to the biller')).toBeInTheDocument();
    expect(screen.getByText('Biller confirmed')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open payment' })).toHaveAttribute(
      'href',
      '/payments/p9',
    );
    expect(screen.getByRole('link', { name: 'Vinit Sharma' })).toHaveAttribute('href', '/users/u1');
    // Final: nothing to check.
    expect(screen.queryByRole('button', { name: 'Check now' })).toBeNull();
  });

  it('a recharge has no fetched bill', async () => {
    api.fetchBillPayment.mockResolvedValue({ ...BILL_DETAIL, fetched_bill: null });
    renderApp('/bill-payments/bp1', signedInState);
    expect(
      await screen.findByText(
        'A recharge: this biller sends no bill, so the user chose the amount.',
      ),
    ).toBeInTheDocument();
  });

  it('a refused bill says why, and what the user was told', async () => {
    api.fetchBillPayment.mockResolvedValue({
      ...REFUND_PENDING,
      needs_attention: false,
      can_recheck: false,
      payment: {
        ...REFUND_PENDING.payment,
        status: 'refunded',
        refund_status: 'processed',
        gateway_refund_id: 'rfnd_BILLBILL123456',
      },
    });
    renderApp('/bill-payments/bp1', signedInState);

    expect(
      await screen.findByText('The biller refused the payment (the user is refunded)'),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The biller didn't accept this payment. Your money is being refunded."),
    ).toBeInTheDocument();
    expect(screen.getByText('rfnd_BILLBILL123456')).toBeInTheDocument();
    expect(screen.getByText('Failed', { selector: 'p' })).toBeInTheDocument();
  });

  it('a bill stuck with the biller can be checked now', async () => {
    const user = userEvent.setup();
    api.fetchBillPayment.mockResolvedValue(STUCK);
    api.recheckBillPayment.mockResolvedValue({ ...BILL_DETAIL });
    renderApp('/bill-payments/bp1', signedInState);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'the biller hasn’t confirmed it yet',
    );
    await user.click(screen.getByRole('button', { name: 'Check now' }));

    expect(api.recheckBillPayment).toHaveBeenCalledWith('bp1');
    expect(await screen.findByText('TEST6AF8BD9A1DBF407F')).toBeInTheDocument();
    expect(screen.getAllByText('Paid to biller').length).toBeGreaterThan(0);
    // Final now: the panel goes away.
    expect(screen.queryByRole('button', { name: 'Check now' })).toBeNull();
  });

  it('a refund that didn’t go through is explained, and errors are shown', async () => {
    const user = userEvent.setup();
    api.fetchBillPayment.mockResolvedValue(REFUND_PENDING);
    api.recheckBillPayment.mockRejectedValue(
      new ApiError(
        503,
        'payment_gateway_unavailable',
        'The payment provider is not reachable. Try again in a moment.',
        null,
      ),
    );
    renderApp('/bill-payments/bp1', signedInState);

    expect(await screen.findByText(/the user’s refund hasn’t gone through/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Check now' }));
    expect(
      await screen.findByText('The payment provider is not reachable. Try again in a moment.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check now' })).toBeEnabled();
  });

  it('when it became final meanwhile, says so and shows it as it is now', async () => {
    const user = userEvent.setup();
    api.fetchBillPayment.mockResolvedValueOnce(STUCK).mockResolvedValue(BILL_DETAIL);
    api.recheckBillPayment.mockRejectedValue(
      new ApiError(409, 'bill_payment_settled', 'This bill payment is already final', null),
    );
    renderApp('/bill-payments/bp1', signedInState);

    await user.click(await screen.findByRole('button', { name: 'Check now' }));
    await waitFor(() => expect(api.fetchBillPayment).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('TEST6AF8BD9A1DBF407F')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check now' })).toBeNull();
  });

  it('an unknown bill payment says not found', async () => {
    api.fetchBillPayment.mockRejectedValue(
      new ApiError(404, 'bill_payment_not_found', 'Bill payment not found', null),
    );
    renderApp('/bill-payments/nope', signedInState);
    expect(await screen.findByText('Bill payment not found')).toBeInTheDocument();
  });
});

describe('links between payments, bills and users', () => {
  it('a payment for a bill links to it', async () => {
    api.fetchPayment.mockResolvedValue({ ...PAYMENT_DETAIL, bill_payment_id: 'bp1' });
    renderApp('/payments/p1', signedInState);
    expect(await screen.findByRole('link', { name: 'A bill payment' })).toHaveAttribute(
      'href',
      '/bill-payments/bp1',
    );
  });

  it("a user's page lists their bill payments", async () => {
    const user = userEvent.setup();
    renderApp('/users/u1', signedInState);
    await screen.findByRole('heading', { name: 'Vinit Sharma' });

    await user.click(screen.getByRole('tab', { name: 'Bill payments' }));

    const panel = screen.getByRole('tabpanel', { name: 'Bill payments' });
    expect(await within(panel).findByText('Karnataka Power (Test)')).toBeInTheDocument();
    expect(api.fetchBillPayments).toHaveBeenCalledWith({ user_id: 'u1', limit: 25, offset: 0 });
    expect(within(panel).queryByRole('link', { name: 'Vinit Sharma' })).toBeNull();
  });
});
