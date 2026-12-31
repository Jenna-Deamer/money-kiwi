export const REVIEW_STATUS_META = {
  GREEN: {
    label: 'Ready',
    className: 'bg-income-soft text-income-dark border-income-border',
  },
  BLUE: {
    label: 'Match found',
    className: 'bg-info-soft text-info-dark border-info-border',
  },
  RED: {
    label: 'Needs review',
    className: 'bg-danger-soft text-danger border-danger-border',
  },
  EXCLUDED: {
    label: 'Excluded',
    className: 'bg-surface-muted text-txt-muted border-soft',
  },
};

export const TRANSACTION_TYPE_OPTIONS = [
  { value: 'INCOME', label: 'Income' },
  { value: 'EXPENSE', label: 'Expense' },
  { value: 'TRANSFER', label: 'Transfer' },
];

const VALID_TYPES = new Set(TRANSACTION_TYPE_OPTIONS.map((option) => option.value));
const MAX_MEMO_LENGTH = 255;

const IGNORED_CONTEXT_KEYS = new Set([
  'account_name',
  'account_type',
  'account',
  'status',
  'currency',
  'transaction_time',
  'time',
  'balance',
  'running_balance',
]);

const PREFERRED_CONTEXT_KEYS = [
  'transaction_sub_type',
  'transaction_type',
  'notes',
  'note',
  'tags',
  'tag',
  'memo',
  'category',
];

export function formatExtraContextSummary(extraContext, memoText = '') {
  if (!extraContext || typeof extraContext !== 'object' || Array.isArray(extraContext)) {
    return '';
  }

  const normalizedMemo = String(memoText ?? '').trim().toLowerCase();
  const entries = Object.entries(extraContext)
    .map(([key, value]) => [key.trim().toLowerCase(), String(value ?? '').trim()])
    .filter(([key, value]) => key && value && !IGNORED_CONTEXT_KEYS.has(key));

  if (entries.length === 0) return '';

  const priority = (key) => {
    const idx = PREFERRED_CONTEXT_KEYS.indexOf(key);
    return idx === -1 ? PREFERRED_CONTEXT_KEYS.length : idx;
  };

  entries.sort((a, b) => priority(a[0]) - priority(b[0]));

  const seen = new Set();
  const parts = [];
  for (const [, value] of entries) {
    const lowered = value.toLowerCase();
    if (lowered === normalizedMemo || seen.has(lowered)) continue;
    seen.add(lowered);
    parts.push(value);
    if (parts.length >= 3) break;
  }

  return parts.join(' · ');
}

export function buildCategoryPaths(categories) {
  const byId = new Map((categories ?? []).map((category) => [category.id, category]));
  const cache = new Map();

  function getPath(category, seen = new Set()) {
    if (cache.has(category.id)) return cache.get(category.id);
    if (!category.parentId || seen.has(category.id)) return category.name;

    const parent = byId.get(category.parentId);
    if (!parent) return category.name;

    seen.add(category.id);
    const path = `${getPath(parent, seen)} > ${category.name}`;
    cache.set(category.id, path);
    return path;
  }

  const paths = new Map();
  for (const category of categories ?? []) {
    paths.set(category.id, getPath(category));
  }
  return paths;
}

export function buildReviewContext({ categories = [], accounts = [], sourceAccountId = '' }) {
  const safeCategories = Array.isArray(categories) ? categories : [];
  const safeAccounts = Array.isArray(accounts) ? accounts : [];
  const categoryById = new Map(safeCategories.map((category) => [category.id, category]));
  const categoryPaths = buildCategoryPaths(safeCategories);

  const categoryOptionsByType = {
    INCOME: [],
    EXPENSE: [],
    TRANSFER: [],
  };

  const parentIds = new Set(
    safeCategories.map((category) => category.parentId).filter(Boolean)
  );

  for (const category of safeCategories) {
    if (!categoryOptionsByType[category.type] || parentIds.has(category.id)) continue;
    categoryOptionsByType[category.type].push({
      id: category.id,
      label: categoryPaths.get(category.id) || category.name,
    });
  }

  for (const type of Object.keys(categoryOptionsByType)) {
    categoryOptionsByType[type].sort((a, b) => a.label.localeCompare(b.label));
  }

  const activeAccounts = safeAccounts
    .filter((account) => account.status !== 'archived')
    .sort((a, b) => a.name.localeCompare(b.name));

  const transferAccounts = activeAccounts.filter((account) => account.id !== sourceAccountId);
  const transferAccountIds = new Set(transferAccounts.map((account) => account.id));
  const sourceAccount = safeAccounts.find((account) => account.id === sourceAccountId) ?? null;
  const isInvestmentAccount = sourceAccount?.category === 'investments';

  const availableTypes = isInvestmentAccount
    ? TRANSACTION_TYPE_OPTIONS.filter((option) => option.value !== 'EXPENSE')
    : TRANSACTION_TYPE_OPTIONS;

  return {
    sourceAccountId,
    sourceAccount,
    isInvestmentAccount,
    availableTypes,
    categoryById,
    categoryPaths,
    categoryOptionsByType,
    activeAccounts,
    transferAccounts,
    transferAccountIds,
  };
}

export function createInitialReviewRows(transactions = []) {
  return (transactions ?? []).map((transaction) => {
    const originalDescription = transaction.description ?? '';
    const suggestedMemo = transaction.suggestedMemo ?? null;

    return {
      tempId: transaction.tempId,
      rowIndex: transaction.rowIndex,
      date: transaction.date,
      amount: transaction.amount,
      direction: transaction.direction,
      originalDescription,
      suggestedMemo,
      extraContext: transaction.extraContext ?? {},
      memo: originalDescription || suggestedMemo || '',
      memoEdited: false,
      type: transaction.type,
      categoryId: transaction.categoryId ?? '',
      toAccountId:
        transaction.type === 'TRANSFER' ? (transaction.suggestedToAccountId ?? '') : '',
      excluded: Boolean(transaction.duplicateMatch?.autoExcluded),
      duplicateMatch: transaction.duplicateMatch ?? null,
      duplicateDismissed: false,
      transferMatch: transaction.transferMatch ?? null,
      transferMatchAction: null,
      linkToTransactionId: null,
      confidence: transaction.confidence ?? null,
      matchSource: transaction.matchSource ?? null,
      initialReviewStatus: transaction.reviewStatus === 'YELLOW' ? 'YELLOW' : 'RED',
      reviewReasons: transaction.reviewReasons ?? [],
      userEdited: false,
    };
  });
}

export function getRowValidationIssue(row, context) {
  if (!row || row.excluded) return null;

  if (!VALID_TYPES.has(row.type)) {
    return 'Select a transaction type';
  }

  if (context.isInvestmentAccount && row.type === 'EXPENSE') {
    return 'Expenses are not allowed on investment accounts';
  }

  if (row.type === 'TRANSFER') {
    if (!row.toAccountId || !context.transferAccountIds.has(row.toAccountId)) {
      return row.direction === 'INCOMING' ? 'Select source account' : 'Select destination account';
    }

    if (row.categoryId) {
      const category = context.categoryById.get(row.categoryId);
      if (!category || category.type !== 'TRANSFER') {
        return 'Select a transfer category';
      }
    }

    return null;
  }

  const category = row.categoryId ? context.categoryById.get(row.categoryId) : null;
  if (!category || category.type !== row.type) {
    return 'Select a category';
  }

  return null;
}

export function deriveReviewStatus(row, context) {
  if (row.excluded) return 'EXCLUDED';

  const hasUnresolvedDuplicate = Boolean(row.duplicateMatch && !row.duplicateDismissed);
  const hasUnresolvedTransferMatch = Boolean(row.transferMatch && !row.transferMatchAction);
  if (hasUnresolvedDuplicate || hasUnresolvedTransferMatch) return 'BLUE';

  const issue = getRowValidationIssue(row, context);
  if (issue) return 'RED';

  if (row.userEdited || row.initialReviewStatus === 'YELLOW') return 'GREEN';

  return 'RED';
}

export function applyRowUpdate(row, patch, context) {
  const next = { ...row };

  if (patch.excluded !== undefined) {
    next.excluded = Boolean(patch.excluded);
    return next;
  }

  if (patch.dismissDuplicate === true) {
    if (next.duplicateMatch) next.duplicateDismissed = true;
    if (next.transferMatch) next.transferMatchAction = 'DISMISS';
    next.excluded = false;
    return next;
  }

  if (patch.linkTransferMatch === true && next.transferMatch) {
    next.type = 'TRANSFER';
    next.toAccountId = next.transferMatch.accountId;
    next.linkToTransactionId = next.transferMatch.transactionId;
    next.transferMatchAction = 'LINK';
    next.excluded = false;
    next.userEdited = true;

    const currentCategory = next.categoryId ? context.categoryById.get(next.categoryId) : null;
    if (!currentCategory || currentCategory.type !== 'TRANSFER') {
      next.categoryId = '';
    }
    return next;
  }

  if (patch.memo !== undefined) {
    next.memo = String(patch.memo).slice(0, MAX_MEMO_LENGTH);
    next.memoEdited = true;
    next.userEdited = true;
  }

  if (patch.type !== undefined) {
    next.type = patch.type;
    const currentCategory = next.categoryId ? context.categoryById.get(next.categoryId) : null;
    if (!currentCategory || currentCategory.type !== next.type) {
      next.categoryId = '';
    }
    if (next.type !== 'TRANSFER') {
      next.toAccountId = '';
      next.linkToTransactionId = null;
    }
    next.userEdited = true;
  }

  if (patch.categoryId !== undefined) {
    next.categoryId = patch.categoryId;
    next.userEdited = true;
  }

  if (patch.toAccountId !== undefined) {
    next.toAccountId = patch.toAccountId;
    if (
      next.linkToTransactionId &&
      patch.toAccountId !== next.transferMatch?.accountId
    ) {
      next.linkToTransactionId = null;
    }
    next.userEdited = true;
  }

  if (patch.confirm === true && getRowValidationIssue(next, context) === null) {
    next.userEdited = true;
  }

  return next;
}

export function summarizeReviewRows(rows, context) {
  let includedCount = 0;
  let excludedCount = 0;
  let autoExcludedCount = 0;
  let readyCount = 0;
  let matchFoundCount = 0;
  let transferMatchCount = 0;
  let needsReviewCount = 0;

  for (const row of rows ?? []) {
    const status = deriveReviewStatus(row, context);
    if (status === 'EXCLUDED') {
      excludedCount += 1;
      if (row.duplicateMatch?.autoExcluded) autoExcludedCount += 1;
      continue;
    }

    includedCount += 1;
    if (status === 'GREEN') {
      readyCount += 1;
    } else if (status === 'BLUE') {
      matchFoundCount += 1;
      if (row.transferMatch && !row.transferMatchAction) {
        transferMatchCount += 1;
      }
    } else {
      needsReviewCount += 1;
    }
  }

  return {
    totalCount: (rows ?? []).length,
    includedCount,
    excludedCount,
    autoExcludedCount,
    readyCount,
    matchFoundCount,
    transferMatchCount,
    needsReviewCount,
    canCommit: includedCount > 0 && needsReviewCount === 0 && matchFoundCount === 0,
  };
}

export function buildCommitPayload(rows) {
  return (rows ?? [])
    .filter((row) => !row.excluded)
    .map((row) => ({
      tempId: row.tempId,
      date: row.date,
      amount: row.amount,
      type: row.type,
      direction: row.type === 'TRANSFER' ? row.direction : null,
      memo: row.memo.trim() || null,
      categoryId: row.categoryId || null,
      toAccountId: row.type === 'TRANSFER' ? row.toAccountId || null : null,
      linkToTransactionId:
        row.type === 'TRANSFER' ? row.linkToTransactionId || null : null,
    }));
}
