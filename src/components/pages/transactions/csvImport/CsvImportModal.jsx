import { useEffect, useState } from 'react';
import Modal from '@/components/shared/Modal';
import Button from '@/components/shared/ui/buttons/Button';
import CsvUploadStep from './CsvUploadStep';
import CsvMappingStep from './CsvMappingStep';
import { normalizeCsvImport } from './csvImportMapping';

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

  const hasProgress = step !== 'upload' && Boolean(importData);

  const requestClose = () => {
    if (hasProgress) {
      setIsConfirmingClose(true);
      return;
    }

    onClose();
  };

  const handleUploaded = (data) => {
    setImportData(normalizeCsvImport(data));
    setStep('mapping');
  };

  const handleBack = () => {
    setImportData(null);
    setStep('upload');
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

      {isOpen && step === 'mapping' && importData && (
        <CsvMappingStep
          isOpen={isOpen && !isConfirmingClose}
          importData={importData}
          onBack={handleBack}
          onDone={requestClose}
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
