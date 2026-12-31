import { useEffect, useState } from 'react';
import { formatCurrency } from '@/utils/currencyHelper';
import { formatDisplayDate } from '@/utils/dateHelper';
import {
  REVIEW_STATUS_META,
  TRANSACTION_TYPE_OPTIONS,
  deriveReviewStatus,
  formatExtraContextSummary,
  getRowValidationIssue,
} from './csvReviewHelper';

function formatAccountOption(account) {
  return `${account.name}${account.institution ? ` (${account.institution})` : ''}`;
}

function CsvReviewMobileCard({ row, reviewContext, onUpdateRow, disabled }) {
  const status = deriveReviewStatus(row, reviewContext);
  const statusMeta = REVIEW_STATUS_META[status];
  const issue = getRowValidationIssue(row, reviewContext);
  const isRowDisabled = disabled || row.excluded;
  const isIncoming = row.direction === 'INCOMING';
  const formattedAmount = `${isIncoming ? '+' : '-'}${formatCurrency(row.amount)}`;

  const [memo, setMemo] = useState(row.memo);

  useEffect(() => {
    setMemo(row.memo);
  }, [row.memo]);

  const commitMemo = () => {
    if (memo !== row.memo) {
      onUpdateRow(row.tempId, { memo });
    }
  };

  const categoryOptions = reviewContext.categoryOptionsByType[row.type] ?? [];
  const typeOptions =
    reviewContext.isInvestmentAccount && row.type === 'EXPENSE'
      ? TRANSACTION_TYPE_OPTIONS
      : reviewContext.availableTypes;

  const showSuggestedMemoHint =
    !row.originalDescription &&
    Boolean(row.suggestedMemo) &&
    !row.memoEdited &&
    memo === row.suggestedMemo;

  const contextSummary = formatExtraContextSummary(row.extraContext, memo);
  const isMissingRequiredCategory =
    !row.excluded && row.type !== 'TRANSFER' && !row.categoryId;
  const isMissingTransferAccount =
    !row.excluded &&
    row.type === 'TRANSFER' &&
    (!row.toAccountId || !reviewContext.transferAccountIds.has(row.toAccountId));

  const isUnresolvedTransferMatch = Boolean(
    row.transferMatch && !row.transferMatchAction
  );

  const readyOriginLabel =
    status === 'GREEN' && row.linkToTransactionId
      ? `Linked to ${row.transferMatch?.accountName || 'account'}`
      : status === 'GREEN' && !row.userEdited
        ? row.matchSource === 'HISTORY'
          ? 'From history'
          : row.matchSource === 'DUPLICATE'
            ? 'Imported anyway'
            : 'AI suggested'
        : null;

  const rowContextLabel = `${row.date} ${memo || formatCurrency(row.amount)}`;

  return (
    <div
      className={`space-y-3 rounded-lg border border-soft p-3.5 ${
        row.excluded ? 'bg-surface-muted/40' : 'bg-canvas-card'
      }`}
    >
      {/* Top bar: checkbox + status on left, amount + date on right */}
      <div className='flex items-start justify-between gap-3'>
        <div className='flex items-start gap-2'>
          <label className='flex min-h-11 min-w-11 -m-2.5 cursor-pointer items-center justify-center'>
            <input
              type='checkbox'
              checked={!row.excluded}
              onChange={(event) =>
                onUpdateRow(row.tempId, { excluded: !event.target.checked })
              }
              disabled={disabled}
              aria-label={`Include row ${rowContextLabel}`}
              className='h-5 w-5 cursor-pointer accent-kiwi-primary focus-primary'
            />
          </label>
          <div className='flex flex-col items-start gap-1.5'>
            <span
              className={`badge inline-flex items-center whitespace-nowrap px-2.5 py-1 text-small font-semibold ${statusMeta.className}`}
            >
              {statusMeta.label}
            </span>

            {readyOriginLabel && (
              <span className='text-xs text-txt-muted'>{readyOriginLabel}</span>
            )}

            {status === 'EXCLUDED' && row.duplicateMatch?.autoExcluded && (
              <span className='text-xs text-txt-muted'>Matched recurring</span>
            )}
          </div>
        </div>

        <div className='shrink-0 text-right'>
          <p
            className={`text-base font-semibold tabular-nums ${
              row.excluded
                ? 'text-txt-muted line-through'
                : isIncoming
                  ? 'text-income'
                  : 'text-txt-main'
            }`}
          >
            {formattedAmount}
          </p>
          <p className='text-small text-txt-muted'>{formatDisplayDate(row.date)}</p>
        </div>
      </div>

      {/* Touch-friendly row action buttons for Match found or valid Needs review */}
      {status === 'BLUE' && isUnresolvedTransferMatch && (
        <div className='flex flex-col gap-2 sm:flex-row'>
          <button
            type='button'
            onClick={() => onUpdateRow(row.tempId, { linkTransferMatch: true })}
            disabled={disabled}
            className='min-h-10 w-full cursor-pointer rounded-md border border-info-border bg-info-soft px-3.5 py-2 text-small font-semibold text-info-dark focus-primary disabled:cursor-not-allowed disabled:opacity-50'
          >
            Link as transfer
          </button>
          <button
            type='button'
            onClick={() => onUpdateRow(row.tempId, { dismissDuplicate: true })}
            disabled={disabled}
            className='min-h-10 w-full cursor-pointer rounded-md border border-kiwi-primary/40 bg-kiwi-soft px-3.5 py-2 text-small font-semibold text-kiwi-dark focus-primary disabled:cursor-not-allowed disabled:opacity-50'
          >
            Import anyway
          </button>
        </div>
      )}

      {status === 'BLUE' && !isUnresolvedTransferMatch && (
        <button
          type='button'
          onClick={() => onUpdateRow(row.tempId, { dismissDuplicate: true })}
          disabled={disabled}
          className='min-h-10 w-full cursor-pointer rounded-md border border-kiwi-primary/40 bg-kiwi-soft px-3.5 py-2 text-small font-semibold text-kiwi-dark focus-primary disabled:cursor-not-allowed disabled:opacity-50'
        >
          Import anyway
        </button>
      )}

      {status === 'RED' && !issue && !row.excluded && (
        <button
          type='button'
          onClick={() => onUpdateRow(row.tempId, { confirm: true })}
          disabled={disabled}
          className='min-h-10 w-full cursor-pointer rounded-md border border-kiwi-primary/40 bg-kiwi-soft px-3.5 py-2 text-small font-semibold text-kiwi-dark focus-primary disabled:cursor-not-allowed disabled:opacity-50'
        >
          Confirm
        </button>
      )}

      {/* Memo + context / duplicate hint */}
      <div className='space-y-1.5'>
        <input
          type='text'
          value={memo}
          maxLength={255}
          placeholder='Add memo...'
          disabled={isRowDisabled}
          onChange={(event) => setMemo(event.target.value)}
          onBlur={commitMemo}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          aria-label={`Memo for ${row.date}`}
          className={`input-standard min-h-11 px-3 py-2.5 text-base font-semibold ${
            row.excluded ? 'text-txt-muted line-through' : 'text-txt-main'
          }`}
        />

        {(showSuggestedMemoHint || contextSummary) && (
          <p className='text-small text-txt-muted'>
            {showSuggestedMemoHint && <span className='italic'>AI suggested memo</span>}
            {showSuggestedMemoHint && contextSummary && ' · '}
            {contextSummary}
          </p>
        )}

        {row.duplicateMatch && !row.duplicateDismissed && (
          <p className='text-small font-medium text-info-dark'>
            {row.duplicateMatch.autoExcluded ? (
              <>
                Already posted by recurring
                {row.duplicateMatch.memo ? ` “${row.duplicateMatch.memo}”` : ''}
              </>
            ) : row.duplicateMatch.matchKind === 'EXISTING_TRANSFER' ? (
              <>
                Already linked transfer
                {row.duplicateMatch.counterpartyAccountName
                  ? ` with ${row.duplicateMatch.counterpartyAccountName}`
                  : ''}
                {' · '}
                {formatDisplayDate(row.duplicateMatch.date)}
              </>
            ) : row.duplicateMatch.matchConfidence === 'EXACT' ? (
              'Already in account (exact match)'
            ) : (
              <>
                Matches {row.duplicateMatch.memo ? `“${row.duplicateMatch.memo}”` : 'existing row'}
                {' · '}
                {formatDisplayDate(row.duplicateMatch.date)}
                {row.duplicateMatch.status === 'UPCOMING' ? ' (Upcoming)' : ''}
              </>
            )}
          </p>
        )}

        {row.transferMatch && !row.transferMatchAction && (
          <p className='text-small font-medium text-info-dark'>
            Matches {formatCurrency(row.transferMatch.amount)} in {row.transferMatch.accountName}
            {' · '}
            {formatDisplayDate(row.transferMatch.date)}
          </p>
        )}
      </div>

      {/* Type + Category */}
      <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
        <select
          value={row.type}
          disabled={isRowDisabled}
          onChange={(event) => onUpdateRow(row.tempId, { type: event.target.value })}
          aria-label={`Type for ${rowContextLabel}`}
          className='input-standard min-h-11 px-3 py-2.5 text-base font-medium'
        >
          {typeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          value={row.categoryId}
          disabled={isRowDisabled}
          onChange={(event) => onUpdateRow(row.tempId, { categoryId: event.target.value })}
          aria-label={`Category for ${rowContextLabel}`}
          className={`input-standard min-h-11 px-3 py-2.5 text-base ${
            isMissingRequiredCategory ? 'border-danger-border font-medium text-danger' : ''
          }`}
        >
          <option value=''>
            {row.type === 'TRANSFER' ? '-- Optional category --' : '-- Select category --'}
          </option>
          {categoryOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Transfer account when TRANSFER */}
      {row.type === 'TRANSFER' && (
        <div className='space-y-1'>
          <select
            value={row.toAccountId}
            disabled={isRowDisabled}
            onChange={(event) =>
              onUpdateRow(row.tempId, { toAccountId: event.target.value })
            }
            aria-label={`${
              isIncoming ? 'Transfer from account' : 'Transfer to account'
            } for ${rowContextLabel}`}
            className={`input-standard min-h-11 px-3 py-2.5 text-base ${
              isMissingTransferAccount ? 'border-danger-border font-medium text-danger' : ''
            }`}
          >
            <option value=''>
              {isIncoming ? '-- From account --' : '-- To account --'}
            </option>
            {reviewContext.transferAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {formatAccountOption(account)}
              </option>
            ))}
          </select>
          <span className='block text-small text-txt-muted'>
            {isIncoming ? 'Incoming from account' : 'Outgoing to account'}
          </span>
        </div>
      )}

      {status === 'RED' && issue && (
        <small role='alert' className='field-error'>
          {issue}
        </small>
      )}
    </div>
  );
}

function CsvReviewMobile({
  rows,
  reviewContext,
  allIncluded,
  someIncluded,
  totalCount,
  onUpdateRow,
  onToggleAllExcluded,
  disabled,
}) {
  return (
    <div className='space-y-2.5'>
      <label className='flex min-h-11 cursor-pointer items-center gap-3 py-1 text-base font-medium text-txt-main'>
        <input
          type='checkbox'
          checked={allIncluded}
          ref={(el) => {
            if (el) el.indeterminate = someIncluded;
          }}
          onChange={(event) => onToggleAllExcluded(!event.target.checked)}
          disabled={disabled || totalCount === 0}
          aria-label={allIncluded ? 'Exclude all rows' : 'Include all rows'}
          className='h-5 w-5 cursor-pointer accent-kiwi-primary focus-primary'
        />
        <span>{allIncluded ? 'Exclude all rows' : 'Include all rows'}</span>
      </label>

      <div className='max-h-[52vh] space-y-3 overflow-y-auto pr-0.5'>
        {rows.length === 0 ? (
          <p className='rounded-md border border-soft bg-canvas-card px-4 py-8 text-center text-small text-txt-muted'>
            No rows match this filter.
          </p>
        ) : (
          rows.map((row) => (
            <CsvReviewMobileCard
              key={row.tempId}
              row={row}
              reviewContext={reviewContext}
              onUpdateRow={onUpdateRow}
              disabled={disabled}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default CsvReviewMobile;
