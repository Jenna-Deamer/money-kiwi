import { useMutation } from '@tanstack/react-query';
import { uploadCSV } from '@/utils/api/csvImporter';
import { toast } from 'sonner';

export function useUploadCSV() {
  return useMutation({
    mutationFn: (file) => uploadCSV(file),
    onSuccess: (data) => {
      toast.success(`Uploaded ${data?.filename ?? 'CSV file'} successfully`);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to upload CSV');
    },
  });
}
