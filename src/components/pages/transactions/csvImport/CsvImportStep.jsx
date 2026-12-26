import Modal from '@/components/shared/Modal';
import Button from '@/components/shared/ui/buttons/Button';
import { LoadingSpinner } from '@/components/shared/ui/LoadingSpinner';
import { usePreviewCSV } from '@/hooks/useCsvImporter';
import { formatCurrency } from '@/utils/currencyHelper';

function CsvImportStep({ isOpen, importData, onBack, onClose }) {
  const file = importData?.file;
  const accountId = importData?.accountId;
  const mapping = importData?.mapping;

  const { data, isLoading, error } = usePreviewCSV({
    file,
    accountId,
    mapping,
    enabled: isOpen && Boolean(file && accountId && mapping),
  });

  const summary = data?.summary;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title='Preview import'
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

          {!isLoading && !error && summary && (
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
                <p className='text-small text-alert' role='alert'>
                  {summary.invalidCount} row{summary.invalidCount === 1 ? '' : 's'} had a missing or invalid
                  date or amount and {summary.invalidCount === 1 ? 'is' : 'are'} excluded from the totals.
                </p>
              )}
            </>
          )}

          {!isLoading && !error && !summary && (
            <p>No import data available to preview.</p>
          )}
        </div>
      }
      footer={
        <>
          <Button onClick={onBack} disabled={isLoading} intent='subtle'>
            Back
          </Button>
          <Button onClick={onClose}>
            Close
          </Button>
        </>
      }
    />
  );
}

export default CsvImportStep;
