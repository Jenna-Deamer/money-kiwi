import { useMemo, useState } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CsvCategorizeTable from '@/components/pages/transactions/csvImport/CsvCategorizeTable';
import {
  applyRowUpdate,
  buildCommitPayload,
  buildReviewContext,
  createInitialReviewRows,
  deriveReviewStatus,
  summarizeReviewRows,
} from '@/components/pages/transactions/csvImport/csvReviewHelper';

const SAMPLE_CATEGORIES = [
  { id: 'cat-food', name: 'Food', type: 'EXPENSE', parentId: null },
  { id: 'cat-groceries', name: 'Groceries', type: 'EXPENSE', parentId: 'cat-food' },
  { id: 'cat-emp', name: 'Employment', type: 'INCOME', parentId: null },
  { id: 'cat-pay', name: 'Paycheque', type: 'INCOME', parentId: 'cat-emp' },
  { id: 'cat-sav', name: 'Savings', type: 'TRANSFER', parentId: null },
  { id: 'cat-sav-tx', name: 'Savings Transfer', type: 'TRANSFER', parentId: 'cat-sav' },
];

const SAMPLE_ACCOUNTS = [
  { id: 'acc-cheq', name: 'Chequing', institution: 'RBC', category: 'banking', status: 'active' },
  { id: 'acc-sav', name: 'Savings', institution: 'EQ Bank', category: 'banking', status: 'active' },
  { id: 'acc-old', name: 'Old Card', institution: 'TD', category: 'credit', status: 'archived' },
  { id: 'acc-inv', name: 'TFSA', institution: 'Wealthsimple', category: 'investments', status: 'active' },
];

function InteractiveReviewHarness({
  transactions,
  sourceAccountId = 'acc-cheq',
  categories = SAMPLE_CATEGORIES,
  accounts = SAMPLE_ACCOUNTS,
}) {
  const [rows, setRows] = useState(() => createInitialReviewRows(transactions));
  const reviewContext = useMemo(
    () => buildReviewContext({ categories, accounts, sourceAccountId }),
    [categories, accounts, sourceAccountId]
  );
  const reviewSummary = useMemo(
    () => summarizeReviewRows(rows, reviewContext),
    [rows, reviewContext]
  );

  return (
    <>
      <div data-testid='can-commit'>{String(reviewSummary.canCommit)}</div>
      <CsvCategorizeTable
        filename='statement.csv'
        rows={rows}
        warnings={[]}
        invalidRows={[]}
        reviewContext={reviewContext}
        reviewSummary={reviewSummary}
        onUpdateRow={(tempId, patch) =>
          setRows((prev) =>
            prev.map((row) =>
              row.tempId === tempId ? applyRowUpdate(row, patch, reviewContext) : row
            )
          )
        }
        onToggleAllExcluded={(excluded) =>
          setRows((prev) => prev.map((row) => ({ ...row, excluded })))
        }
        onExcludeAllMatches={() =>
          setRows((prev) =>
            prev.map((row) =>
              deriveReviewStatus(row, reviewContext) === 'BLUE'
                ? { ...row, excluded: true }
                : row
            )
          )
        }
        onImportAllMatchesAnyway={() =>
          setRows((prev) =>
            prev.map((row) =>
              deriveReviewStatus(row, reviewContext) === 'BLUE'
                ? applyRowUpdate(row, { dismissDuplicate: true }, reviewContext)
                : row
            )
          )
        }
        onLinkAllTransfers={() =>
          setRows((prev) =>
            prev.map((row) =>
              deriveReviewStatus(row, reviewContext) === 'BLUE' &&
              row.transferMatch &&
              !row.transferMatchAction
                ? applyRowUpdate(row, { linkTransferMatch: true }, reviewContext)
                : row
            )
          )
        }
      />
    </>
  );
}

describe('CsvCategorizeTable editable review flow', () => {
  it('renders human-readable status labels and updates RED row to Ready when resolved', async () => {
    const user = userEvent.setup();
    render(
      <InteractiveReviewHarness
        transactions={[
          {
            tempId: 'row_1',
            rowIndex: 1,
            date: '2026-12-10',
            description: 'No Frills',
            amount: 84.5,
            direction: 'OUTGOING',
            type: 'EXPENSE',
            categoryId: 'cat-groceries',
            suggestedToAccountId: null,
            suggestedMemo: null,
            confidence: 'high',
            reviewStatus: 'YELLOW',
            reviewReasons: [],
          },
          {
            tempId: 'row_2',
            rowIndex: 2,
            date: '2026-12-11',
            description: '',
            amount: 25.0,
            direction: 'OUTGOING',
            type: 'EXPENSE',
            categoryId: null,
            suggestedToAccountId: null,
            suggestedMemo: 'Corner Cafe',
            confidence: 'low',
            reviewStatus: 'RED',
            reviewReasons: ['MISSING_CATEGORY'],
          },
        ]}
      />
    );

    expect(screen.queryByText('YELLOW')).not.toBeInTheDocument();
    expect(screen.queryByText('RED')).not.toBeInTheDocument();

    const rows = screen.getAllByRole('row');
    const firstRow = rows[1];
    const secondRow = rows[2];

    expect(within(firstRow).getByText('Ready')).toBeInTheDocument();
    expect(within(firstRow).getByText('AI suggested')).toBeInTheDocument();
    expect(within(secondRow).getByText('Needs review')).toBeInTheDocument();
    expect(within(secondRow).getByText('AI suggested memo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ready: 1/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /needs review: 1/i })).toBeInTheDocument();
    expect(screen.getByTestId('can-commit')).toHaveTextContent('false');

    const memoInput = within(secondRow).getByRole('textbox');
    expect(memoInput).toHaveValue('Corner Cafe');
    await user.clear(memoInput);
    await user.type(memoInput, 'Morning Coffee');
    expect(within(secondRow).queryByText('AI suggested memo')).not.toBeInTheDocument();

    const categorySelect = within(secondRow).getByLabelText(/category for/i);
    await user.selectOptions(categorySelect, 'cat-groceries');

    expect(within(secondRow).getByText('Ready')).toBeInTheDocument();
    expect(screen.getByTestId('can-commit')).toHaveTextContent('true');
  });

  it('filters categories by type, resets mismatched category on type change, and confirms transfers', async () => {
    const user = userEvent.setup();
    render(
      <InteractiveReviewHarness
        transactions={[
          {
            tempId: 'row_1',
            rowIndex: 1,
            date: '2026-12-11',
            description: 'Transfer to EQ',
            amount: 500,
            direction: 'OUTGOING',
            type: 'TRANSFER',
            categoryId: null,
            suggestedToAccountId: 'acc-sav',
            suggestedMemo: null,
            confidence: 'high',
            reviewStatus: 'RED',
            reviewReasons: ['TRANSFER_REQUIRES_CONFIRMATION'],
          },
        ]}
      />
    );

    const row = screen.getAllByRole('row')[1];
    expect(within(row).getByText('Needs review')).toBeInTheDocument();
    expect(within(row).getByText('Outgoing to account')).toBeInTheDocument();

    const transferSelect = within(row).getByLabelText(/transfer to account/i);
    const transferOptionLabels = Array.from(transferSelect.options).map((o) => o.textContent);
    expect(transferOptionLabels).toContain('Savings (EQ Bank)');
    expect(transferOptionLabels).not.toContain('Chequing (RBC)');
    expect(transferOptionLabels).not.toContain('Old Card (TD)');

    // Confirming a pre-filled valid transfer marks it Ready without requiring a category
    await user.click(within(row).getByRole('button', { name: 'Confirm' }));
    expect(within(row).getByText('Ready')).toBeInTheDocument();
    expect(screen.getByTestId('can-commit')).toHaveTextContent('true');

    // Switching type to INCOME clears transfer account and filters categories to INCOME
    const typeSelect = within(row).getByLabelText(/type for/i);
    await user.selectOptions(typeSelect, 'INCOME');

    const updatedCategorySelect = within(row).getByLabelText(/category for/i);
    const incomeLabels = Array.from(updatedCategorySelect.options).map((o) => o.textContent);
    expect(incomeLabels).toContain('Employment > Paycheque');
    expect(incomeLabels).not.toContain('Food > Groceries');
    expect(within(row).queryByLabelText(/transfer .* account/i)).not.toBeInTheDocument();
    expect(within(row).getByText('Needs review')).toBeInTheDocument();
    expect(screen.getByTestId('can-commit')).toHaveTextContent('false');
  });

  it('excludes rows from review blocking and disables their inputs', async () => {
    const user = userEvent.setup();
    render(
      <InteractiveReviewHarness
        transactions={[
          {
            tempId: 'row_1',
            rowIndex: 1,
            date: '2026-12-10',
            description: 'Salary',
            amount: 2000,
            direction: 'INCOMING',
            type: 'INCOME',
            categoryId: 'cat-pay',
            suggestedToAccountId: null,
            suggestedMemo: null,
            confidence: 'high',
            reviewStatus: 'YELLOW',
            reviewReasons: [],
          },
          {
            tempId: 'row_2',
            rowIndex: 2,
            date: '2026-12-11',
            description: 'Mystery Charge',
            amount: 12,
            direction: 'OUTGOING',
            type: 'EXPENSE',
            categoryId: null,
            suggestedToAccountId: null,
            suggestedMemo: null,
            confidence: 'low',
            reviewStatus: 'RED',
            reviewReasons: ['MISSING_CATEGORY'],
          },
        ]}
      />
    );

    expect(screen.getByTestId('can-commit')).toHaveTextContent('false');

    const secondRow = screen.getAllByRole('row')[2];
    const includeCheckbox = within(secondRow).getByRole('checkbox');
    await user.click(includeCheckbox);

    expect(within(secondRow).getByText('Excluded')).toBeInTheDocument();
    expect(within(secondRow).getByRole('textbox')).toBeDisabled();
    expect(screen.getByTestId('can-commit')).toHaveTextContent('true');
  });

  it('flags EXPENSE rows on investment accounts as Needs review', () => {
    const context = buildReviewContext({
      categories: SAMPLE_CATEGORIES,
      accounts: SAMPLE_ACCOUNTS,
      sourceAccountId: 'acc-inv',
    });

    const [row] = createInitialReviewRows([
      {
        tempId: 'row_1',
        rowIndex: 1,
        date: '2026-12-11',
        description: 'Fee',
        amount: 15,
        direction: 'OUTGOING',
        type: 'EXPENSE',
        categoryId: 'cat-groceries',
        suggestedToAccountId: null,
        suggestedMemo: null,
        confidence: 'high',
        reviewStatus: 'YELLOW',
        reviewReasons: [],
      },
    ]);

    expect(context.isInvestmentAccount).toBe(true);
    expect(context.availableTypes.map((t) => t.value)).toEqual(['INCOME', 'TRANSFER']);
    expect(deriveReviewStatus(row, context)).toBe('RED');
  });

  it('displays extraContext clues and filters rows via status pills', async () => {
    const user = userEvent.setup();
    render(
      <InteractiveReviewHarness
        transactions={[
          {
            tempId: 'row_1',
            rowIndex: 1,
            date: '2026-11-20',
            description: 'Erik',
            amount: 9.26,
            direction: 'OUTGOING',
            type: 'EXPENSE',
            categoryId: 'cat-groceries',
            suggestedToAccountId: null,
            suggestedMemo: null,
            extraContext: {
              transaction_sub_type: 'E Transfer',
              notes: 'Lunch',
              currency: 'CAD',
              status: 'Completed',
            },
            confidence: 'high',
            reviewStatus: 'YELLOW',
            reviewReasons: [],
          },
          {
            tempId: 'row_2',
            rowIndex: 2,
            date: '2026-11-21',
            description: 'Unknown',
            amount: 15,
            direction: 'OUTGOING',
            type: 'EXPENSE',
            categoryId: null,
            suggestedToAccountId: null,
            suggestedMemo: null,
            extraContext: {},
            confidence: 'low',
            reviewStatus: 'RED',
            reviewReasons: ['MISSING_CATEGORY'],
          },
        ]}
      />
    );

    expect(screen.getByText('E Transfer · Lunch')).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(3);

    await user.click(screen.getByRole('button', { name: /needs review: 1/i }));
    expect(screen.getAllByRole('row')).toHaveLength(2);
    expect(screen.queryByText('E Transfer · Lunch')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /all: 2/i }));
    expect(screen.getAllByRole('row')).toHaveLength(3);
  });

  it('buildCommitPayload omits excluded rows and preserves transfer direction only for transfers', () => {
    const rows = createInitialReviewRows([
      {
        tempId: 'row_1',
        rowIndex: 1,
        date: '2026-12-10',
        description: '  No Frills  ',
        amount: 55.25,
        direction: 'OUTGOING',
        type: 'EXPENSE',
        categoryId: 'cat-groceries',
        suggestedToAccountId: null,
        suggestedMemo: null,
        reviewStatus: 'YELLOW',
      },
      {
        tempId: 'row_2',
        rowIndex: 2,
        date: '2026-12-11',
        description: 'Transfer',
        amount: 200,
        direction: 'INCOMING',
        type: 'TRANSFER',
        categoryId: null,
        suggestedToAccountId: 'acc-sav',
        suggestedMemo: null,
        reviewStatus: 'RED',
      },
      {
        tempId: 'row_3',
        rowIndex: 3,
        date: '2026-12-12',
        description: 'Skip me',
        amount: 10,
        direction: 'OUTGOING',
        type: 'EXPENSE',
        categoryId: null,
        suggestedToAccountId: null,
        suggestedMemo: null,
        reviewStatus: 'RED',
      },
    ]);
    rows[2].excluded = true;

    expect(buildCommitPayload(rows)).toEqual([
      {
        tempId: 'row_1',
        date: '2026-12-10',
        amount: 55.25,
        type: 'EXPENSE',
        direction: null,
        memo: 'No Frills',
        categoryId: 'cat-groceries',
        toAccountId: null,
        linkToTransactionId: null,
      },
      {
        tempId: 'row_2',
        date: '2026-12-11',
        amount: 200,
        type: 'TRANSFER',
        direction: 'INCOMING',
        memo: 'Transfer',
        categoryId: null,
        toAccountId: 'acc-sav',
        linkToTransactionId: null,
      },
    ]);
  });

  it('blocks commit on Match found rows, supports Import anyway / Exclude all matches, and auto-excludes posted recurring', async () => {
    const user = userEvent.setup();
    render(
      <InteractiveReviewHarness
        transactions={[
          {
            tempId: 'row_1',
            rowIndex: 1,
            date: '2026-11-26',
            description: 'No Frills',
            amount: 84.5,
            direction: 'OUTGOING',
            type: 'EXPENSE',
            categoryId: 'cat-groceries',
            suggestedToAccountId: null,
            suggestedMemo: null,
            reviewStatus: 'YELLOW',
            duplicateMatch: {
              transactionId: 'tx-1',
              date: '2026-11-26',
              amount: 84.5,
              type: 'EXPENSE',
              memo: 'No Frills',
              status: 'POSTED',
              categoryName: 'Groceries',
              isRecurring: false,
              autoExcluded: false,
              matchConfidence: 'EXACT',
              daysDiff: 0,
            },
          },
          {
            tempId: 'row_2',
            rowIndex: 2,
            date: '2026-11-26',
            description: 'Coffee',
            amount: 6.5,
            direction: 'OUTGOING',
            type: 'EXPENSE',
            categoryId: 'cat-groceries',
            suggestedToAccountId: null,
            suggestedMemo: null,
            reviewStatus: 'YELLOW',
            duplicateMatch: {
              transactionId: 'tx-2',
              date: '2026-11-26',
              amount: 6.5,
              type: 'EXPENSE',
              memo: 'Morning Coffee',
              status: 'POSTED',
              categoryName: 'Dining Out',
              isRecurring: false,
              autoExcluded: false,
              matchConfidence: 'POSSIBLE',
              daysDiff: 0,
            },
          },
          {
            tempId: 'row_3',
            rowIndex: 3,
            date: '2026-11-26',
            description: 'Rent (1400)',
            amount: 1400,
            direction: 'OUTGOING',
            type: 'EXPENSE',
            categoryId: 'cat-groceries',
            suggestedToAccountId: null,
            suggestedMemo: null,
            reviewStatus: 'YELLOW',
            duplicateMatch: {
              transactionId: 'tx-3',
              date: '2026-11-26',
              amount: 1400,
              type: 'EXPENSE',
              memo: 'Rent',
              status: 'POSTED',
              categoryName: 'Rent / Mortgage',
              isRecurring: true,
              autoExcluded: true,
              matchConfidence: 'EXACT',
              daysDiff: 0,
            },
          },
        ]}
      />
    );

    expect(screen.getByTestId('can-commit')).toHaveTextContent('false');
    expect(screen.getByRole('button', { name: /match found: 2/i })).toBeInTheDocument();
    expect(screen.getByText('Matched recurring')).toBeInTheDocument();

    const rows = screen.getAllByRole('row');
    expect(within(rows[1]).getByText('Match found')).toBeInTheDocument();
    expect(within(rows[3]).getByText('Excluded')).toBeInTheDocument();

    // Import anyway on row 1 resolves it to Ready
    await user.click(within(rows[1]).getByRole('button', { name: 'Import anyway' }));
    expect(within(rows[1]).getByText('Ready')).toBeInTheDocument();
    expect(screen.getByTestId('can-commit')).toHaveTextContent('false');

    // Exclude all matches clears the remaining match on row 2
    await user.click(screen.getByRole('button', { name: 'Exclude all matches' }));
    expect(within(rows[2]).getByText('Excluded')).toBeInTheDocument();
    expect(screen.getByTestId('can-commit')).toHaveTextContent('true');
  });

  it('renders mobile card layout when viewport is mobile and supports inline edits', async () => {
    const user = userEvent.setup();
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    });

    try {
      render(
        <InteractiveReviewHarness
          transactions={[
            {
              tempId: 'row_1',
              rowIndex: 1,
              date: '2026-12-10',
              description: 'No Frills',
              amount: 42.5,
              direction: 'OUTGOING',
              type: 'EXPENSE',
              categoryId: null,
              suggestedToAccountId: null,
              suggestedMemo: null,
              reviewStatus: 'RED',
              reviewReasons: ['MISSING_CATEGORY'],
            },
          ]}
        />
      );

      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.getByText('10 Dec 2026')).toBeInTheDocument();
      expect(screen.getByTestId('can-commit')).toHaveTextContent('false');

      const categorySelect = screen.getByLabelText(/category for/i);
      await user.selectOptions(categorySelect, 'cat-groceries');

      expect(screen.getByTestId('can-commit')).toHaveTextContent('true');
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('links cross-account transfer matches to Ready and includes linkToTransactionId in commit payload', async () => {
    const user = userEvent.setup();
    render(
      <InteractiveReviewHarness
        transactions={[
          {
            tempId: 'row_1',
            rowIndex: 1,
            date: '2026-12-10',
            description: 'PAYMENT THANK YOU/PAIEMEN T MERCI',
            amount: 394.05,
            direction: 'INCOMING',
            type: 'TRANSFER',
            categoryId: 'cat-sav-tx',
            suggestedToAccountId: 'acc-sav',
            suggestedMemo: null,
            reviewStatus: 'RED',
            transferMatch: {
              transactionId: 'other-tx-uuid',
              accountId: 'acc-sav',
              accountName: 'Savings',
              institution: 'EQ Bank',
              date: '2026-12-09',
              amount: 394.05,
              type: 'EXPENSE',
              memo: 'Credit Card Payment',
              status: 'POSTED',
              categoryName: null,
              daysDiff: 1,
            },
          },
        ]}
      />
    );

    const row = screen.getAllByRole('row')[1];
    expect(within(row).getByText('Match found')).toBeInTheDocument();
    expect(within(row).getByText(/Matches \$394\.05 in Savings · 09 Dec 2026/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Link all transfers' })).toBeInTheDocument();
    expect(screen.getByTestId('can-commit')).toHaveTextContent('false');

    await user.click(within(row).getByRole('button', { name: 'Link as transfer' }));

    expect(within(row).getByText('Ready')).toBeInTheDocument();
    expect(within(row).getByText('Linked to Savings')).toBeInTheDocument();
    expect(screen.getByTestId('can-commit')).toHaveTextContent('true');
  });
});
