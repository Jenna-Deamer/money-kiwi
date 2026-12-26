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

export function previewCSV({ file, accountId, mapping }) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('accountId', accountId);
  formData.append('mapping', JSON.stringify(mapping));

  return apiRequest(`${BASE}/preview`, {
    method: 'POST',
    body: formData,
  });
}
