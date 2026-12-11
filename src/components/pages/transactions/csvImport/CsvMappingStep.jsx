import Modal from '@/components/shared/Modal';
import Button from '@/components/shared/ui/buttons/Button';

function CsvMappingStep({ isOpen, filename, onBack, onClose }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title='Mapping'
      body={
        <div className='space-y-2'>
          <p>
            Your CSV file was uploaded successfully.
          </p>
          <p className='text-sm text-txt-muted'>
            Column mapping will be shown here so you can review and adjust how
            {filename ? ` ${filename}` : ' your file'} maps to transaction fields.
          </p>
        </div>
      }
      footer={
        <>
          <Button onClick={onBack} intent='subtle'>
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

export default CsvMappingStep;
