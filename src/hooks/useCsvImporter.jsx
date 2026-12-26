import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { uploadCSV, previewCSV, categorizeCSV, commitCSV } from '@/utils/api/csvImporter';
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

export function useCategorizeCSV() {
  return useMutation({
    mutationFn: ({ file, accountId, mapping }) =>
      categorizeCSV({ file, accountId, mapping }),
  });
}

export function useCommitCSV() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ accountId, transactions, idempotencyKey }) =>
      commitCSV({ accountId, transactions, idempotencyKey }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['cashflowAnalytics'] });
      queryClient.invalidateQueries({ queryKey: ['investmentsAnalytics'] });

      const count = data?.importedCount ?? 0;
      toast.success(
        `Imported ${count} transaction${count === 1 ? '' : 's'} successfully`
      );
    },
  });
}
