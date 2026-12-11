import Modal from '@/components/shared/Modal';
import Button from '@/components/shared/ui/buttons/Button';

function CsvImportStep({ isOpen, onBack, onClose }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title='Import transactions'
      body={
        <p>
          The import step is not wired up yet.
        </p>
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

export default CsvImportStep;
