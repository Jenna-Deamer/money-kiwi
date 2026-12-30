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

export function CsvIncludeCell({ row, table }) {
  const { onUpdateRow, disabled } = table.options.meta;
  const item = row.original;
  const rowContextLabel = `${item.date} ${item.memo || formatCurrency(item.amount)}`;

  return (
    <input
      type='checkbox'
      checked={!item.excluded}
      onChange={(event) => onUpdateRow(item.tempId, { excluded: !event.target.checked })}
      disabled={disabled}
      aria-label={`Include row ${rowContextLabel}`}
      className='mt-1 h-4 w-4 cursor-pointer accent-kiwi-primary focus-primary'
    />
  );
}

export function CsvStatusCell({ row, table }) {
  const { reviewContext, onUpdateRow, disabled } = table.options.meta;
  const item = row.original;
  const status = deriveReviewStatus(item, reviewContext);
  const statusMeta = REVIEW_STATUS_META[status];
  const issue = getRowValidationIssue(item, reviewContext);

  const isUnresolvedTransferMatch = Boolean(
    item.transferMatch && !item.transferMatchAction
  );

  const readyOriginLabel =
    status === 'GREEN' && item.linkToTransactionId
      ? `Linked to ${item.transferMatch?.accountName || 'account'}`
      : status === 'GREEN' && !item.userEdited
        ? item.matchSource === 'HISTORY'
          ? 'From history'
          : item.matchSource === 'DUPLICATE'
            ? 'Imported anyway'
            : 'AI suggested'
        : null;

  return (
    <div className='flex flex-col items-start gap-1'>
      <span
        className={`badge inline-flex items-center whitespace-nowrap font-semibold ${statusMeta.className}`}
      >
        {statusMeta.label}
      </span>

      {readyOriginLabel && (
        <span className='text-xs text-txt-muted'>{readyOriginLabel}</span>
      )}

      {status === 'EXCLUDED' && item.duplicateMatch?.autoExcluded && (
        <span className='text-xs text-txt-muted'>Matched recurring</span>
      )}

      {status === 'BLUE' && isUnresolvedTransferMatch && (
        <div className='flex flex-col items-start gap-1'>
          <button
            type='button'
            onClick={() => onUpdateRow(item.tempId, { linkTransferMatch: true })}
            disabled={disabled}
            className='cursor-pointer rounded text-xs font-medium text-info-dark underline hover:text-info focus-primary'
          >
            Link as transfer
          </button>
          <button
            type='button'
            onClick={() => onUpdateRow(item.tempId, { dismissDuplicate: true })}
            disabled={disabled}
            className='cursor-pointer rounded text-xs font-medium text-kiwi-primary underline hover:text-kiwi-dark focus-primary'
          >
            Import anyway
          </button>
        </div>
      )}

      {status === 'BLUE' && !isUnresolvedTransferMatch && (
        <button
          type='button'
          onClick={() => onUpdateRow(item.tempId, { dismissDuplicate: true })}
          disabled={disabled}
          className='cursor-pointer rounded text-xs font-medium text-kiwi-primary underline hover:text-kiwi-dark focus-primary'
        >
          Import anyway
        </button>
      )}

      {status === 'RED' && issue && (
        <small role='alert' className='field-error'>
          {issue}
        </small>
      )}

      {status === 'RED' && !issue && !item.excluded && (
        <button
          type='button'
          onClick={() => onUpdateRow(item.tempId, { confirm: true })}
          disabled={disabled}
          className='cursor-pointer rounded text-xs font-medium text-kiwi-primary underline hover:text-kiwi-dark focus-primary'
        >
          Confirm
        </button>
      )}
    </div>
  );
}

export function CsvMemoCategoryCell({ row, table }) {
  const { reviewContext, onUpdateRow, disabled } = table.options.meta;
  const item = row.original;
  const isRowDisabled = disabled || item.excluded;

  const [memo, setMemo] = useState(item.memo);

  useEffect(() => {
    setMemo(item.memo);
  }, [item.memo]);

  const commitMemo = () => {
    if (memo !== item.memo) {
      onUpdateRow(item.tempId, { memo });
    }
  };

  const categoryOptions = reviewContext.categoryOptionsByType[item.type] ?? [];
  const showSuggestedMemoHint =
    !item.originalDescription &&
    Boolean(item.suggestedMemo) &&
    !item.memoEdited &&
    memo === item.suggestedMemo;

  const contextSummary = formatExtraContextSummary(item.extraContext, memo);

  const isMissingRequiredCategory =
    !item.excluded && item.type !== 'TRANSFER' && !item.categoryId;

  const rowContextLabel = `${item.date} ${memo || formatCurrency(item.amount)}`;

  return (
    <div className='flex flex-col gap-1.5'>
      <div>
        <input
          type='text'
          value={memo}
          maxLength={255}
          placeholder='Add memo...'
          disabled={isRowDisabled}
          onChange={(event) => setMemo(event.target.value)}
          onBlur={commitMemo}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.currentTarget.blur();
            }
          }}
          aria-label={`Memo for ${item.date}`}
          className={`w-full max-w-md rounded border border-transparent bg-transparent px-1.5 -mx-1.5 py-0.5 text-small font-semibold placeholder:font-normal placeholder:text-txt-muted hover:border-soft hover:bg-canvas-card focus:border-kiwi-primary focus:bg-canvas-card focus-primary disabled:cursor-not-allowed disabled:hover:border-transparent disabled:hover:bg-transparent ${
            item.excluded ? 'text-txt-muted line-through' : 'text-txt-main'
          }`}
        />

        {(showSuggestedMemoHint || contextSummary) && (
          <p className='truncate text-xs text-txt-muted' title={contextSummary || undefined}>
            {showSuggestedMemoHint && <span className='italic'>AI suggested memo</span>}
            {showSuggestedMemoHint && contextSummary && ' · '}
            {contextSummary}
          </p>
        )}

        {item.duplicateMatch && !item.duplicateDismissed && (
          <p className='text-xs font-medium text-info-dark'>
            {item.duplicateMatch.autoExcluded ? (
              <>
                Already posted by recurring
                {item.duplicateMatch.memo ? ` “${item.duplicateMatch.memo}”` : ''}
              </>
            ) : item.duplicateMatch.matchKind === 'EXISTING_TRANSFER' ? (
              <>
                Already linked transfer
                {item.duplicateMatch.counterpartyAccountName
                  ? ` with ${item.duplicateMatch.counterpartyAccountName}`
                  : ''}
                {' · '}
                {formatDisplayDate(item.duplicateMatch.date)}
              </>
            ) : item.duplicateMatch.matchConfidence === 'EXACT' ? (
              'Already in account (exact match)'
            ) : (
              <>
                Matches {item.duplicateMatch.memo ? `“${item.duplicateMatch.memo}”` : 'existing row'}
                {' · '}
                {formatDisplayDate(item.duplicateMatch.date)}
                {item.duplicateMatch.status === 'UPCOMING' ? ' (Upcoming)' : ''}
              </>
            )}
          </p>
        )}

        {item.transferMatch && !item.transferMatchAction && (
          <p className='text-xs font-medium text-info-dark'>
            Matches {formatCurrency(item.transferMatch.amount)} in {item.transferMatch.accountName}
            {' · '}
            {formatDisplayDate(item.transferMatch.date)}
          </p>
        )}
      </div>

      <select
        value={item.categoryId}
        disabled={isRowDisabled}
        onChange={(event) =>
          onUpdateRow(item.tempId, { categoryId: event.target.value })
        }
        aria-label={`Category for ${rowContextLabel}`}
        className={`w-full max-w-sm cursor-pointer rounded border bg-canvas-card px-2 py-1 text-xs focus-primary disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-txt-muted ${
          isMissingRequiredCategory
            ? 'border-danger-border font-medium text-danger'
            : 'border-soft text-txt-main'
        }`}
      >
        <option value=''>
          {item.type === 'TRANSFER' ? '-- Optional category --' : '-- Select category --'}
        </option>
        {categoryOptions.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function CsvAmountCell({ row }) {
  const item = row.original;
  const isIncoming = item.direction === 'INCOMING';
  const formattedAmount = `${isIncoming ? '+' : '-'}${formatCurrency(item.amount)}`;

  return (
    <span
      className={`inline-block pt-0.5 font-semibold tabular-nums ${
        item.excluded
          ? 'text-txt-muted line-through'
          : isIncoming
            ? 'text-income'
            : 'text-txt-main'
      }`}
    >
      {formattedAmount}
    </span>
  );
}

export function CsvTypeTransferCell({ row, table }) {
  const { reviewContext, onUpdateRow, disabled } = table.options.meta;
  const item = row.original;
  const isRowDisabled = disabled || item.excluded;
  const isIncoming = item.direction === 'INCOMING';

  const typeOptions =
    reviewContext.isInvestmentAccount && item.type === 'EXPENSE'
      ? TRANSACTION_TYPE_OPTIONS
      : reviewContext.availableTypes;

  const isMissingTransferAccount =
    !item.excluded &&
    item.type === 'TRANSFER' &&
    (!item.toAccountId || !reviewContext.transferAccountIds.has(item.toAccountId));

  const rowContextLabel = `${item.date} ${item.memo || formatCurrency(item.amount)}`;

  return (
    <div className='flex flex-col gap-1.5'>
      <select
        value={item.type}
        disabled={isRowDisabled}
        onChange={(event) => onUpdateRow(item.tempId, { type: event.target.value })}
        aria-label={`Type for ${rowContextLabel}`}
        className='w-full cursor-pointer rounded border border-soft bg-canvas-card px-2 py-1 text-small font-medium text-txt-main focus-primary disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-txt-muted'
      >
        {typeOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {item.type === 'TRANSFER' && (
        <div className='space-y-0.5'>
          <select
            value={item.toAccountId}
            disabled={isRowDisabled}
            onChange={(event) =>
              onUpdateRow(item.tempId, { toAccountId: event.target.value })
            }
            aria-label={`${
              isIncoming ? 'Transfer from account' : 'Transfer to account'
            } for ${rowContextLabel}`}
            className={`w-full cursor-pointer rounded border bg-canvas-card px-2 py-1 text-xs focus-primary disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-txt-muted ${
              isMissingTransferAccount
                ? 'border-danger-border font-medium text-danger'
                : 'border-soft text-txt-main'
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
          <span className='block text-xs text-txt-muted'>
            {isIncoming ? 'Incoming from account' : 'Outgoing to account'}
          </span>
        </div>
      )}
    </div>
  );
}
