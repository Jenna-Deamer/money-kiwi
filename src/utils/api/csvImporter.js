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

export function categorizeCSV({ file, accountId, mapping }) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('accountId', accountId);
  formData.append('mapping', JSON.stringify(mapping));

  return apiRequest(`${BASE}/categorize`, {
    method: 'POST',
    body: formData,
  });
}

export function commitCSV({ accountId, transactions, idempotencyKey }) {
  return apiRequest(`${BASE}/commit`, {
    method: 'POST',
    body: JSON.stringify({
      accountId,
      transactions,
      idempotencyKey,
    }),
  });
}
