import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import Modal from '@/components/shared/Modal';
import Button from '@/components/shared/ui/buttons/Button';
import FormField from '@/components/shared/ui/form/FormField';
import { useUploadCSV } from '@/hooks/useCsvImporter';
import { useAccounts } from '@/hooks/useAccounts';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function CsvUploadStep({
  isOpen,
  onClose,
  onUploaded,
  initialFile = null,
  initialAccountId = '',
}) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(initialFile);
  const [accountId, setAccountId] = useState(initialAccountId);
  const [fileError, setFileError] = useState('');
  const [accountError, setAccountError] = useState('');
  const { mutate: upload, isPending: isUploading } = useUploadCSV();
  const {
    data: accounts,
    isLoading: isLoadingAccounts,
    error: accountsError,
  } = useAccounts();

  const activeAccounts = (accounts ?? [])
    .filter((account) => account.status !== 'archived')
    .sort((a, b) => a.name.localeCompare(b.name));

  const handleClose = () => {
    if (!isUploading) onClose();
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0] ?? null;
    setFileError('');

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setFileError('Please select a CSV file.');
      event.target.value = '';
      setFile(null);
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setFileError('CSV file must be 5 MB or smaller.');
      event.target.value = '';
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  const handleAccountChange = (event) => {
    setAccountId(event.target.value);
    setAccountError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    let hasError = false;

    if (!file) {
      setFileError('Select a CSV file to upload.');
      hasError = true;
    } else {
      setFileError('');
    }

    if (!accountId) {
      setAccountError('Select an account.');
      hasError = true;
    } else {
      setAccountError('');
    }

    if (hasError) return;

    upload(file, {
      onSuccess: (data) => {
        setFileError('');
        setAccountError('');
        onUploaded({ ...data, file, accountId });
      },
      onError: (uploadError) => {
        setFileError(uploadError.message || 'Failed to upload CSV');
      },
    });
  };

  const accountsErrorId = accountsError ? 'Failed to load accounts.' : '';

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title='Import CSV'
      body={
        <form id='csv-upload-form' onSubmit={handleSubmit}>
          <p>
            Upload a CSV file exported from your bank to start.
          </p>

          <FormField
            label='Account'
            htmlFor='csv-account'
            error={accountError || accountsErrorId}
          >
            <select
              id='csv-account'
              name='accountId'
              value={accountId}
              onChange={handleAccountChange}
              className='input-standard'
              disabled={isUploading || isLoadingAccounts}
              required
            >
              <option value=''>
                {isLoadingAccounts ? 'Loading accounts...' : '-- Select Account --'}
              </option>
              {activeAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label='CSV file' htmlFor='csv-file' error={fileError}>
            <input
              ref={fileInputRef}
              id='csv-file'
              name='file'
              type='file'
              accept='.csv,text/csv'
              className='input-standard'
              onChange={handleFileChange}
              disabled={isUploading}
            />
          </FormField>

          {file && (
            <p className='mt-2'>
              Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
            </p>
          )}
        </form>
      }
      footer={
        <>
          <Button onClick={handleClose} disabled={isUploading} intent='subtle'>
            Cancel
          </Button>
          <Button
            type='submit'
            form='csv-upload-form'
            isLoading={isUploading}
            loadingText='Uploading...'
            leftIcon={<Upload className='icon-sm' />}
            disabled={!file || !accountId || isLoadingAccounts || Boolean(accountsError)}
          >
            Upload CSV
          </Button>
        </>
      }
    />
  );
}

export default CsvUploadStep;
