import { useEffect, useState } from 'react';
import Modal from '@/components/shared/Modal';
import Button from '@/components/shared/ui/buttons/Button';
import CsvUploadStep from './CsvUploadStep';
import CsvMappingStep from './CsvMappingStep';
import CsvImportStep from './CsvImportStep';

function CsvImportModal({ isOpen, onClose }) {
  const [step, setStep] = useState('upload');
  const [file, setFile] = useState(null);
  const [accountId, setAccountId] = useState('');
  const [uploadData, setUploadData] = useState(null);
  const [confirmedMapping, setConfirmedMapping] = useState(null);
  const [isConfirmingClose, setIsConfirmingClose] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setStep('upload');
      setFile(null);
      setAccountId('');
      setUploadData(null);
      setConfirmedMapping(null);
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

  const handleUploaded = ({ file: uploadedFile, accountId: uploadedAccountId, ...data }) => {
    setFile(uploadedFile);
    setAccountId(uploadedAccountId);
    setUploadData(data);
    setConfirmedMapping(null);
    setStep('mapping');
  };

  const handleBack = () => {
    setUploadData(null);
    setConfirmedMapping(null);
    setStep('upload');
  };

  const handleMappingConfirmed = (mapping) => {
    setConfirmedMapping(mapping);
    setStep('import');
  };

  const handleBackToMapping = () => {
    setStep('mapping');
  };

  const discardAndClose = () => {
    setIsConfirmingClose(false);
    onClose();
  };

  const effectiveMapping = confirmedMapping ?? uploadData?.mapping ?? null;

  const mappingStepData = uploadData
    ? { ...uploadData, mapping: effectiveMapping }
    : null;

  const importStepData = uploadData
    ? { file, accountId, uploadData, mapping: effectiveMapping }
    : null;

  return (
    <>
      {isOpen && step === 'upload' && (
        <CsvUploadStep
          isOpen={isOpen && !isConfirmingClose}
          onClose={requestClose}
          onUploaded={handleUploaded}
          initialFile={file}
          initialAccountId={accountId}
        />
      )}

      {isOpen && step === 'mapping' && (
        <CsvMappingStep
          isOpen={isOpen && !isConfirmingClose}
          importData={mappingStepData}
          onBack={handleBack}
          onClose={requestClose}
          onConfirm={handleMappingConfirmed}
        />
      )}

      {isOpen && step === 'import' && (
        <CsvImportStep
          isOpen={isOpen && !isConfirmingClose}
          importData={importStepData}
          onBack={handleBackToMapping}
          onClose={requestClose}
          onCompleted={discardAndClose}
        />
      )}

      <Modal
        isOpen={isOpen && isConfirmingClose}
        onClose={() => setIsConfirmingClose(false)}
        title='Discard Import?'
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
