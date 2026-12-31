import { useMemo, useRef, useState } from 'react';
import Modal from '@/components/shared/Modal';
import Button from '@/components/shared/ui/buttons/Button';
import { LoadingSpinner } from '@/components/shared/ui/LoadingSpinner';
import { usePreviewCSV, useCategorizeCSV, useCommitCSV } from '@/hooks/useCsvImporter';
import { useCategories } from '@/hooks/useCategory';
import { useAccounts } from '@/hooks/useAccounts';
import { formatCurrency } from '@/utils/currencyHelper';
import CsvCategorizeTable from './CsvCategorizeTable';
import {
  applyRowUpdate,
  buildCommitPayload,
  buildReviewContext,
  createInitialReviewRows,
  deriveReviewStatus,
  summarizeReviewRows,
} from './csvReviewHelper';

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `csv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function CsvImportStep({ isOpen, importData, onBack, onClose, onCompleted }) {
  const file = importData?.file;
  const accountId = importData?.accountId;
  const mapping = importData?.mapping;

  const { data: categories } = useCategories();
  const { data: accounts } = useAccounts();

  const { data, isLoading, error } = usePreviewCSV({
    file,
    accountId,
    mapping,
    enabled: isOpen && Boolean(file && accountId && mapping),
  });

  const {
    mutate: categorize,
    data: categorizedData,
    isPending: isCategorizing,
    error: categorizeError,
  } = useCategorizeCSV();

  const {
    mutate: commit,
    isPending: isCommitting,
    error: commitError,
    reset: resetCommit,
  } = useCommitCSV();

  const [reviewRows, setReviewRows] = useState([]);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const commitInFlightRef = useRef(false);

  const reviewContext = useMemo(
    () =>
      buildReviewContext({
        categories: categories ?? [],
        accounts: accounts ?? [],
        sourceAccountId: accountId ?? '',
      }),
    [categories, accounts, accountId]
  );

  const reviewSummary = useMemo(
    () => summarizeReviewRows(reviewRows, reviewContext),
    [reviewRows, reviewContext]
  );

  const summary = data?.summary;

  const handleCategorize = () => {
    if (!file || !accountId || !mapping) return;
    resetCommit();
    categorize(
      { file, accountId, mapping },
      {
        onSuccess: (response) => {
          setReviewRows(createInitialReviewRows(response?.transactions));
          setIdempotencyKey(createIdempotencyKey());
        },
      }
    );
  };

  const handleUpdateRow = (tempId, patch) => {
    resetCommit();
    setReviewRows((currentRows) =>
      currentRows.map((row) =>
        row.tempId === tempId ? applyRowUpdate(row, patch, reviewContext) : row
      )
    );
  };

  const handleToggleAllExcluded = (excluded) => {
    resetCommit();
    setReviewRows((currentRows) =>
      currentRows.map((row) => ({ ...row, excluded }))
    );
  };

  const handleExcludeAllMatches = () => {
    resetCommit();
    setReviewRows((currentRows) =>
      currentRows.map((row) =>
        deriveReviewStatus(row, reviewContext) === 'BLUE'
          ? { ...row, excluded: true }
          : row
      )
    );
  };

  const handleImportAllMatchesAnyway = () => {
    resetCommit();
    setReviewRows((currentRows) =>
      currentRows.map((row) =>
        deriveReviewStatus(row, reviewContext) === 'BLUE'
          ? applyRowUpdate(row, { dismissDuplicate: true }, reviewContext)
          : row
      )
    );
  };

  const handleLinkAllTransfers = () => {
    resetCommit();
    setReviewRows((currentRows) =>
      currentRows.map((row) =>
        deriveReviewStatus(row, reviewContext) === 'BLUE' &&
        row.transferMatch &&
        !row.transferMatchAction
          ? applyRowUpdate(row, { linkTransferMatch: true }, reviewContext)
          : row
      )
    );
  };

  const handleCommit = () => {
    if (
      !accountId ||
      !reviewSummary.canCommit ||
      isCommitting ||
      commitInFlightRef.current
    ) {
      return;
    }

    const transactions = buildCommitPayload(reviewRows);
    if (transactions.length === 0) return;

    commitInFlightRef.current = true;
    commit(
      {
        accountId,
        transactions,
        idempotencyKey: idempotencyKey || createIdempotencyKey(),
      },
      {
        onSuccess: () => {
          commitInFlightRef.current = false;
          if (onCompleted) onCompleted();
          else onClose();
        },
        onError: () => {
          commitInFlightRef.current = false;
        },
      }
    );
  };

  const handleClose = () => {
    if (!isCommitting) onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={categorizedData || isCategorizing ? 'Review Transactions' : 'Import Summary'}
      size={categorizedData ? '3xl' : 'md'}
      body={
        <div className='space-y-3'>
          {isLoading && (
            <div className='flex flex-col items-center gap-2 py-4'>
              <LoadingSpinner />
              <p>Normalizing transactions...</p>
            </div>
          )}

          {!isLoading && error && (
            <div className='form-error' role='alert'>
              <p>{error.message || 'Failed to preview CSV import.'}</p>
            </div>
          )}

          {isCategorizing && (
            <div className='flex flex-col items-center gap-2 py-6 text-center'>
              <LoadingSpinner />
              <p className='font-medium text-txt-main'>Categorizing transactions with AI...</p>
              <p className='text-small text-txt-muted'>
                This can take a couple of minutes for larger files. Please keep this window open.
              </p>
            </div>
          )}

          {!isLoading && !isCategorizing && categorizedData && (
            <>
              {commitError && (
                <div className='form-error' role='alert'>
                  <p>{commitError.message || 'Failed to import transactions.'}</p>
                </div>
              )}
              <CsvCategorizeTable
                filename={categorizedData.filename}
                rows={reviewRows}
                warnings={categorizedData.warnings}
                invalidRows={categorizedData.invalidRows}
                reviewContext={reviewContext}
                reviewSummary={reviewSummary}
                onUpdateRow={handleUpdateRow}
                onToggleAllExcluded={handleToggleAllExcluded}
                onExcludeAllMatches={handleExcludeAllMatches}
                onImportAllMatchesAnyway={handleImportAllMatchesAnyway}
                onLinkAllTransfers={handleLinkAllTransfers}
                disabled={isCommitting}
              />
            </>
          )}

          {!isLoading && !isCategorizing && !error && !categorizedData && summary && (
            <>
              <p>
                {data.filename || 'Your file'} · {summary.totalDataRows} row
                {summary.totalDataRows === 1 ? '' : 's'}
              </p>
              <dl className='space-y-1'>
                <div className='flex justify-between gap-4'>
                  <dt>Valid transactions</dt>
                  <dd>{summary.validCount}</dd>
                </div>
                <div className='flex justify-between gap-4'>
                  <dt>Flagged rows</dt>
                  <dd>{summary.invalidCount}</dd>
                </div>
                <div className='flex justify-between gap-4'>
                  <dt>Incoming</dt>
                  <dd>{formatCurrency(summary.incomingTotal)}</dd>
                </div>
                <div className='flex justify-between gap-4'>
                  <dt>Outgoing</dt>
                  <dd>{formatCurrency(summary.outgoingTotal)}</dd>
                </div>
                <div className='flex justify-between gap-4 font-medium'>
                  <dt>Net</dt>
                  <dd>{formatCurrency(summary.netTotal)}</dd>
                </div>
              </dl>
              {summary.invalidCount > 0 && (
                <p className='text-small text-alert-dark' role='alert'>
                  {summary.invalidCount} row{summary.invalidCount === 1 ? '' : 's'} had a missing or invalid
                  date or amount and {summary.invalidCount === 1 ? 'is' : 'are'} excluded from the totals.
                </p>
              )}
              {categorizeError && (
                <div className='form-error' role='alert'>
                  <p>{categorizeError.message || 'Failed to categorize CSV import.'}</p>
                </div>
              )}
            </>
          )}

          {!isLoading && !isCategorizing && !error && !categorizedData && !summary && (
            <p>No import data available to preview.</p>
          )}
        </div>
      }
      footer={
        <>
          {categorizedData && (
            <p className='mr-auto self-center text-small text-txt-muted'>
              {reviewSummary.matchFoundCount > 0 || reviewSummary.needsReviewCount > 0 ? (
                <span className='font-medium text-danger'>
                  Resolve or exclude{' '}
                  {[
                    reviewSummary.matchFoundCount > 0
                      ? `${reviewSummary.matchFoundCount} match${
                          reviewSummary.matchFoundCount === 1 ? '' : 'es'
                        }`
                      : null,
                    reviewSummary.needsReviewCount > 0
                      ? `${reviewSummary.needsReviewCount} row${
                          reviewSummary.needsReviewCount === 1 ? '' : 's'
                        } needing review`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' and ')}{' '}
                  before importing.
                </span>
              ) : reviewSummary.includedCount === 0 ? (
                'Select at least one row to import.'
              ) : (
                `${reviewSummary.includedCount} transaction${
                  reviewSummary.includedCount === 1 ? '' : 's'
                } ready to import.`
              )}
            </p>
          )}
          <Button
            onClick={onBack}
            disabled={isLoading || isCategorizing || isCommitting}
            intent='subtle'
          >
            Back
          </Button>
          {!categorizedData && !isCategorizing && (
            <Button
              onClick={handleCategorize}
              disabled={!summary || isLoading || Boolean(error)}
            >
              Categorize with AI
            </Button>
          )}
          {categorizedData && !isCategorizing && (
            <Button
              onClick={handleCommit}
              isLoading={isCommitting}
              loadingText='Importing...'
              disabled={!reviewSummary.canCommit || isCommitting}
            >
              Import {reviewSummary.includedCount} Transaction
              {reviewSummary.includedCount === 1 ? '' : 's'}
            </Button>
          )}
        </>
      }
    />
  );
}

export default CsvImportStep;
