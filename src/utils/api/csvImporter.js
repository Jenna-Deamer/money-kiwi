import apiRequest from '@/utils/api/core';
const BASE = '/api/csvImporter';

export function uploadCSV(file) {
  const formData = new FormData();
  formData.append('file', file);

  return apiRequest(`${BASE}/`, {
    method: 'POST',
    body: formData,
  });
}
