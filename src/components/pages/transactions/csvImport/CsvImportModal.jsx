import { useEffect, useState } from 'react';
import Modal from '@/components/shared/Modal';
import Button from '@/components/shared/ui/buttons/Button';
import CsvUploadStep from './CsvUploadStep';
import CsvMappingStep from './CsvMappingStep';
import CsvImportStep from './CsvImportStep';

function CsvImportModal({ isOpen, onClose }) {
  const [step, setStep] = useState('upload');
  const [importData, setImportData] = useState(null);
  const [isConfirmingClose, setIsConfirmingClose] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setStep('upload');
      setImportData(null);
      setIsConfirmingClose(false);
    }
  }, [isOpen]);

  const hasProgress = step !== 'upload';

  const requestClose = () => {
    if (hasProgress) {
      setIsConfirmingClose(true);
      return;
    }

    onClose();
  };

  const handleUploaded = (data) => {
    setImportData(data);
    setStep('mapping');
  };

  const handleBack = () => {
    setImportData(null);
    setStep('upload');
  };

  const handleMappingConfirmed = (mapping) => {
    setImportData((current) => (current ? { ...current, mapping } : current));
    setStep('import');
  };

  const handleBackToMapping = () => {
    setStep('mapping');
  };

  const discardAndClose = () => {
    setIsConfirmingClose(false);
    onClose();
  };

  return (
    <>
      {isOpen && step === 'upload' && (
        <CsvUploadStep
          isOpen={isOpen && !isConfirmingClose}
          onClose={requestClose}
          onUploaded={handleUploaded}
        />
      )}

      {isOpen && step === 'mapping' && (
        <CsvMappingStep
          isOpen={isOpen && !isConfirmingClose}
          importData={importData}
          onBack={handleBack}
          onClose={requestClose}
          onConfirm={handleMappingConfirmed}
        />
      )}

      {isOpen && step === 'import' && (
        <CsvImportStep
          isOpen={isOpen && !isConfirmingClose}
          onBack={handleBackToMapping}
          onClose={requestClose}
        />
      )}

      <Modal
        isOpen={isOpen && isConfirmingClose}
        onClose={() => setIsConfirmingClose(false)}
        title='Discard import?'
        body={
          <p>
            This import is still in progress. Closing now will discard the uploaded file and any progress made.
          </p>
        }
        footer={
          <>
            <Button onClick={() => setIsConfirmingClose(false)} intent='subtle'>
              Keep editing
            </Button>
            <Button onClick={discardAndClose} intent='danger'>
              Discard and close
            </Button>
          </>
        }
      />
    </>
  );
}

export default CsvImportModal;
