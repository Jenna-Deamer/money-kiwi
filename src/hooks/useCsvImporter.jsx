import { useMutation, useQuery } from '@tanstack/react-query';
import { uploadCSV, previewCSV } from '@/utils/api/csvImporter';
import { toast } from 'sonner';

export function useUploadCSV() {
  return useMutation({
    mutationFn: (file) => uploadCSV(file),
    onError: (error) => {
      toast.error(error.message || 'Failed to upload CSV');
    },
  });
}

export function usePreviewCSV({ file, accountId, mapping, enabled = true }) {
  return useQuery({
    queryKey: [
      'csvPreview',
      accountId,
      file?.name,
      file?.size,
      file?.lastModified,
      mapping,
    ],
    queryFn: () => previewCSV({ file, accountId, mapping }),
    enabled: enabled && Boolean(file && accountId && mapping),
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
