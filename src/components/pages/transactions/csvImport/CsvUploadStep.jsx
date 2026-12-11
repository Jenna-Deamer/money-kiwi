import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import Modal from '@/components/shared/Modal';
import Button from '@/components/shared/ui/buttons/Button';
import FormField from '@/components/shared/ui/form/FormField';
import { useUploadCSV } from '@/hooks/useCsvImporter';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function CsvUploadStep({ isOpen, onClose, onUploaded }) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const { mutate: upload, isPending: isUploading } = useUploadCSV();

  const handleClose = () => {
    if (!isUploading) onClose();
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0] ?? null;
    setError('');

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a CSV file.');
      event.target.value = '';
      setFile(null);
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError('CSV file must be 5 MB or smaller.');
      event.target.value = '';
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!file) {
      setError('Select a CSV file to upload.');
      return;
    }

    setError('');
    upload(file, {
      onSuccess: (data) => {
        setFile(null);
        setError('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        onUploaded(data);
      },
      onError: (uploadError) => {
        setError(uploadError.message || 'Failed to upload CSV');
      },
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title='Import CSV'
      body={
        <form id='csv-upload-form' onSubmit={handleSubmit}>
          <p className='text-sm text-txt-muted'>
            Upload a CSV file exported from your bank to start.
          </p>

          <FormField label='CSV file' htmlFor='csv-file' error={error}>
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
            <p className='mt-2 text-sm text-txt-muted'>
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
            disabled={!file}
          >
            Upload CSV
          </Button>
        </>
      }
    />
  );
}

export default CsvUploadStep;
