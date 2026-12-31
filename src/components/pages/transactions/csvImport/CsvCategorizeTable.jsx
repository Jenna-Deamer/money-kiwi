import { useEffect, useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
} from '@tanstack/react-table';
import Button from '@/components/shared/ui/buttons/Button';
import { formatDisplayDate } from '@/utils/dateHelper';
import { REVIEW_STATUS_META, deriveReviewStatus } from './csvReviewHelper';
import {
  CsvAmountCell,
  CsvIncludeCell,
  CsvMemoCategoryCell,
  CsvStatusCell,
  CsvTypeTransferCell,
} from './CsvReviewCells';
import CsvReviewMobile from './CsvReviewMobile';

function SelectAllHeader({ table }) {
  const { allIncluded, someIncluded, totalCount, onToggleAllExcluded, disabled } =
    table.options.meta;

  return (
    <input
      type='checkbox'
      checked={allIncluded}
      ref={(el) => {
        if (el) el.indeterminate = someIncluded;
      }}
      onChange={(event) => onToggleAllExcluded(!event.target.checked)}
      disabled={disabled || totalCount === 0}
      aria-label={allIncluded ? 'Exclude all rows' : 'Include all rows'}
      className='h-4 w-4 cursor-pointer accent-kiwi-primary focus-primary'
    />
  );
}

function StatusFilterPill({ active, onClick, className, children }) {
  return (
    <button
      type='button'
      onClick={onClick}
      aria-pressed={active}
      className={`badge cursor-pointer px-3 py-2 text-small font-semibold transition focus-primary md:px-2 md:py-1 md:text-xs ${className} ${
        active ? 'ring-2 ring-kiwi-primary ring-offset-1' : 'opacity-85 hover:opacity-100'
      }`}
    >
      {children}
    </button>
  );
}

function CsvCategorizeTable({
  filename,
  rows,
  warnings = [],
  invalidRows = [],
  reviewContext,
  reviewSummary,
  onUpdateRow,
  onToggleAllExcluded,
  onExcludeAllMatches,
  onImportAllMatchesAnyway,
  onLinkAllTransfers,
  disabled = false,
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isMobile, setIsMobile] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 767px)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const query = window.matchMedia('(max-width: 767px)');
    const handleChange = (event) => setIsMobile(event.matches);
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  const allIncluded = reviewSummary.totalCount > 0 && reviewSummary.excludedCount === 0;
  const someIncluded =
    reviewSummary.includedCount > 0 && reviewSummary.excludedCount > 0;

  const filteredRows = useMemo(() => {
    if (statusFilter === 'ALL') return rows;
    return rows.filter(
      (row) => deriveReviewStatus(row, reviewContext) === statusFilter
    );
  }, [rows, statusFilter, reviewContext]);

  const toggleFilter = (nextStatus) => {
    setStatusFilter((current) => (current === nextStatus ? 'ALL' : nextStatus));
  };

  const columns = useMemo(
    () => [
      {
        id: 'include',
        header: SelectAllHeader,
        cell: CsvIncludeCell,
        meta: {
          thClassName: 'w-10 text-center',
          tdClassName: 'text-center',
        },
      },
      {
        id: 'status',
        header: 'Status',
        cell: CsvStatusCell,
        meta: {
          thClassName: 'w-36',
        },
      },
      {
        id: 'memoCategory',
        header: 'Memo / Category',
        cell: CsvMemoCategoryCell,
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: CsvAmountCell,
        meta: {
          thClassName: 'w-28 text-right',
          tdClassName: 'text-right whitespace-nowrap',
        },
      },
      {
        accessorKey: 'date',
        header: 'Date',
        cell: (info) => (
          <span className='inline-block pt-0.5 text-small text-txt-main'>
            {formatDisplayDate(info.getValue())}
          </span>
        ),
        meta: {
          thClassName: 'w-32',
          tdClassName: 'whitespace-nowrap',
        },
      },
      {
        id: 'typeTransfer',
        header: 'Type / Transfer',
        cell: CsvTypeTransferCell,
        meta: {
          thClassName: 'w-64',
        },
      },
    ],
    []
  );

  const table = useReactTable({
    data: filteredRows,
    columns,
    getRowId: (row) => row.tempId,
    getCoreRowModel: getCoreRowModel(),
    meta: {
      reviewContext,
      onUpdateRow,
      onToggleAllExcluded,
      allIncluded,
      someIncluded,
      totalCount: reviewSummary.totalCount,
      disabled,
    },
  });

  return (
    <div className='space-y-3'>
      <p className='text-base text-txt-main'>
        Edit any row or uncheck to skip. Resolve{' '}
        <span className='font-semibold text-info-dark'>Match found</span> and{' '}
        <span className='font-semibold text-danger'>Needs review</span> rows before importing.
      </p>

      {reviewSummary.matchFoundCount > 0 && (
        <div className='flex flex-wrap items-center justify-between gap-3 rounded-md border border-info-border bg-info-soft px-3.5 py-2 text-small text-info-dark'>
          <p>
            <strong>
              {reviewSummary.matchFoundCount} match
              {reviewSummary.matchFoundCount === 1 ? '' : 'es'} found
            </strong>{' '}
            against existing transactions.
          </p>
          <div className='flex flex-wrap items-center gap-2.5'>
            {reviewSummary.transferMatchCount > 0 && (
              <Button
                size='sm'
                intent='subtle'
                onClick={onLinkAllTransfers}
                disabled={disabled}
                className='min-h-10 px-3.5 py-2 text-small md:min-h-0 md:px-3 md:py-1 md:text-xs'
              >
                Link all transfers
              </Button>
            )}
            <Button
              size='sm'
              intent='subtle'
              onClick={onExcludeAllMatches}
              disabled={disabled}
              className='min-h-10 px-3.5 py-2 text-small md:min-h-0 md:px-3 md:py-1 md:text-xs'
            >
              Exclude all matches
            </Button>
            <Button
              size='sm'
              intent='subtle'
              onClick={onImportAllMatchesAnyway}
              disabled={disabled}
              className='min-h-10 px-3.5 py-2 text-small md:min-h-0 md:px-3 md:py-1 md:text-xs'
            >
              Import all anyway
            </Button>
          </div>
        </div>
      )}

      {reviewSummary.autoExcludedCount > 0 && (
        <p className='text-small text-txt-muted'>
          {reviewSummary.autoExcludedCount} recurring transaction
          {reviewSummary.autoExcludedCount === 1 ? '' : 's'} already posted{' '}
          {reviewSummary.autoExcludedCount === 1 ? 'was' : 'were'} automatically excluded. You can
          review or re-include {reviewSummary.autoExcludedCount === 1 ? 'it' : 'them'} under{' '}
          <span className='font-medium text-txt-main'>Excluded</span>.
        </p>
      )}

      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-small font-medium text-txt-main'>
          {filename || 'Your file'} · {reviewSummary.includedCount} of {reviewSummary.totalCount} row
          {reviewSummary.totalCount === 1 ? '' : 's'} included
        </p>

        <div
          className='flex flex-wrap items-center gap-2.5 text-xs text-txt-muted md:gap-2'
          role='status'
          aria-live='polite'
        >
          <StatusFilterPill
            active={statusFilter === 'ALL'}
            onClick={() => setStatusFilter('ALL')}
            className='border-soft bg-canvas-card text-txt-main'
          >
            All: {reviewSummary.totalCount}
          </StatusFilterPill>
          <StatusFilterPill
            active={statusFilter === 'GREEN'}
            onClick={() => toggleFilter('GREEN')}
            className={REVIEW_STATUS_META.GREEN.className}
          >
            Ready: {reviewSummary.readyCount}
          </StatusFilterPill>
          {(reviewSummary.matchFoundCount > 0 || statusFilter === 'BLUE') && (
            <StatusFilterPill
              active={statusFilter === 'BLUE'}
              onClick={() => toggleFilter('BLUE')}
              className={REVIEW_STATUS_META.BLUE.className}
            >
              Match found: {reviewSummary.matchFoundCount}
            </StatusFilterPill>
          )}
          <StatusFilterPill
            active={statusFilter === 'RED'}
            onClick={() => toggleFilter('RED')}
            className={REVIEW_STATUS_META.RED.className}
          >
            Needs review: {reviewSummary.needsReviewCount}
          </StatusFilterPill>
          {reviewSummary.excludedCount > 0 && (
            <StatusFilterPill
              active={statusFilter === 'EXCLUDED'}
              onClick={() => toggleFilter('EXCLUDED')}
              className={REVIEW_STATUS_META.EXCLUDED.className}
            >
              Excluded: {reviewSummary.excludedCount}
            </StatusFilterPill>
          )}
        </div>
      </div>

      {warnings.length > 0 && (
        <div
          className='rounded-md border border-alert-border bg-alert-soft p-3 text-small text-alert-dark'
          role='alert'
        >
          <ul className='list-disc space-y-1 pl-4'>
            {warnings.map((warning, index) => (
              <li key={`${warning.code}-${index}`}>{warning.message}</li>
            ))}
          </ul>
        </div>
      )}

      {invalidRows.length > 0 && (
        <p className='text-small text-alert-dark'>
          {invalidRows.length} CSV row{invalidRows.length === 1 ? '' : 's'} had a missing or invalid
          date or amount and {invalidRows.length === 1 ? 'was' : 'were'} excluded before categorization.
        </p>
      )}

      {isMobile ? (
        <CsvReviewMobile
          rows={filteredRows}
          reviewContext={reviewContext}
          allIncluded={allIncluded}
          someIncluded={someIncluded}
          totalCount={reviewSummary.totalCount}
          onUpdateRow={onUpdateRow}
          onToggleAllExcluded={onToggleAllExcluded}
          disabled={disabled}
        />
      ) : (
        <div className='max-h-[55vh] overflow-auto rounded-md border border-soft bg-canvas-card'>
          <table className='w-full min-w-[56rem] table-fixed bg-canvas-card text-left text-small'>
            <caption className='sr-only'>Review imported transactions</caption>
            <thead className='sticky top-0 z-10 border-b border-soft bg-surface-muted'>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      scope='col'
                      className={`px-3 py-2.5 text-small font-semibold text-txt-muted ${
                        header.column.columnDef.meta?.thClassName ?? ''
                      }`}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody className='divide-y divide-soft'>
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className='px-4 py-8 text-center text-small text-txt-muted'>
                    No rows match this filter.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={
                      row.original.excluded
                        ? 'bg-surface-muted/40'
                        : 'bg-canvas-card even:bg-canvas-bg/50'
                    }
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={`px-3 py-3 align-top ${
                          cell.column.columnDef.meta?.tdClassName ?? ''
                        }`}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default CsvCategorizeTable;
