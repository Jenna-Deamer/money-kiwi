import { Controller, useForm } from 'react-hook-form';
import Select from 'react-select';
import Modal from '@/components/shared/Modal';
import Button from '@/components/shared/ui/buttons/Button';

const AMBIGUOUS_DATE_FORMATS = [
  { value: 'MM/DD/YYYY', label: 'Month first (12/10/2026 = Dec 10)' },
  { value: 'DD/MM/YYYY', label: 'Day first (10/12/2026 = Dec 10)' },
];

const AMOUNT_MODES = [
  { value: 'signed', label: 'Signed' },
  { value: 'debitCredit', label: 'Debit & credit' },
];

const totalFormatter = new Intl.NumberFormat('en-CA', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatTotal(value) {
  return totalFormatter.format(Number(value) || 0);
}

function ColumnSelect({ id, label, name, control, options, rules, onColumnChange }) {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => (
        <>
          <Select
            inputId={id}
            aria-label={label}
            className='w-full'
            classNamePrefix='filter-select'
            options={options}
            value={options.find((option) => option.value === field.value) ?? null}
            onChange={(option) => {
              const value = option?.value ?? '';
              if (value !== '') onColumnChange?.(name, value);
              field.onChange(value);
            }}
            onBlur={field.onBlur}
          />
          {fieldState.error && (
            <span className='field-error' role='alert'>
              {fieldState.error.message}
            </span>
          )}
        </>
      )}
    />
  );
}

function ColumnPreview({ column, showTotal = false }) {
  if (!column) return <span className='text-txt-muted'>No column selected</span>;

  return (
    <div className='space-y-1'>
      <p className='break-words font-medium text-txt-main'>
        {column.sample[0] || 'No values'}
      </p>
      <p className='text-xs text-txt-muted'>
        {column.nonEmpty} value{column.nonEmpty === 1 ? '' : 's'}
      </p>
      {showTotal && (
        <p className='text-xs text-txt-muted'>
          Total:{' '}
          <span className='font-medium text-txt-main'>
            {formatTotal(column.numericTotal)}
          </span>
        </p>
      )}
    </div>
  );
}

function CsvMappingStep({ isOpen, importData, onBack, onClose, onConfirm }) {
  const mapping = importData?.mapping ?? {};
  const columns = importData?.columns ?? [];
  const warnings = importData?.warnings ?? [];
  const strippedColumns = importData?.strippedColumns ?? [];

  const { control, handleSubmit, watch, setValue, getValues, setError, clearErrors, formState: { errors } } = useForm({
    defaultValues: {
      dateIndex: mapping.date?.index ?? '',
      dateFormat: mapping.date?.format ?? 'YYYY-MM-DD',
      descriptionIndex: mapping.description?.index ?? '',
      amountMode: mapping.amount?.mode ?? 'signed',
      amountIndex: mapping.amount?.index ?? '',
      outgoingIndex: mapping.amount?.outgoingIndex ?? '',
      incomingIndex: mapping.amount?.incomingIndex ?? '',
    },
  });

  const columnOptions = columns.map((column) => ({
    value: column.index,
    label: `Column ${column.index} — ${column.sample[0] || 'empty'}`,
    column,
  }));

  const amountMode = watch('amountMode');
  const dateIndex = watch('dateIndex');
  const descriptionIndex = watch('descriptionIndex');
  const amountIndex = watch('amountIndex');
  const outgoingIndex = watch('outgoingIndex');
  const incomingIndex = watch('incomingIndex');

  const findColumn = (index) =>
    columnOptions.find((option) => option.value === index)?.column;

  const activeFields =
    amountMode === 'signed'
      ? ['dateIndex', 'descriptionIndex', 'amountIndex']
      : ['dateIndex', 'descriptionIndex', 'outgoingIndex', 'incomingIndex'];

  const activeValues = activeFields.map((name) => getValues(name));
  const hasAllColumns = activeValues.every(
    (value) => value !== '' && value !== null && value !== undefined
  );
  const hasDuplicates = new Set(activeValues).size !== activeValues.length;
  const isComplete = hasAllColumns && !hasDuplicates;

  const clearConflictingColumn = (name, value) => {
    const fields = [
      'dateIndex',
      'descriptionIndex',
      'amountIndex',
      'outgoingIndex',
      'incomingIndex',
    ];

    fields.forEach((field) => {
      if (field !== name && getValues(field) === value) {
        setValue(field, '');
      }
    });
    clearErrors('root');
  };

  const handleAmountModeChange = (mode) => {
    setValue('amountMode', mode);
    clearErrors('root');

    if (mode === 'debitCredit') {
      if (getValues('outgoingIndex') === '' && getValues('amountIndex') !== '') {
        setValue('outgoingIndex', getValues('amountIndex'));
      }
      if (getValues('incomingIndex') === '') {
        const used = new Set([
          getValues('dateIndex'),
          getValues('descriptionIndex'),
          getValues('outgoingIndex'),
        ]);
        const next = columnOptions.find(
          (option) => !used.has(option.value) && option.column.numberScore >= 0.8
        );
        if (next) setValue('incomingIndex', next.value);
      }
    } else if (getValues('amountIndex') === '' && getValues('outgoingIndex') !== '') {
      setValue('amountIndex', getValues('outgoingIndex'));
    }
  };

  const onSubmit = (values) => {
    clearErrors('root');

    const selectedIndices =
      values.amountMode === 'signed'
        ? [values.dateIndex, values.descriptionIndex, values.amountIndex]
        : [
            values.dateIndex,
            values.descriptionIndex,
            values.outgoingIndex,
            values.incomingIndex,
          ];

    if (new Set(selectedIndices).size !== selectedIndices.length) {
      setError('root.duplicate', {
        message: 'Each column can only be mapped once.',
      });
      return;
    }

    const amount =
      values.amountMode === 'signed'
        ? { mode: 'signed', index: Number(values.amountIndex) }
        : {
          mode: 'debitCredit',
          outgoingIndex: Number(values.outgoingIndex),
          incomingIndex: Number(values.incomingIndex),
        };

    const confirmedMapping = {
      date: {
        index: Number(values.dateIndex),
        format: values.dateFormat || mapping.date?.format || 'YYYY-MM-DD',
        ambiguous: Boolean(mapping.date?.ambiguous),
      },
      description: { index: Number(values.descriptionIndex) },
      amount,
    };

    onConfirm?.(confirmedMapping);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title='Map your columns'
      size='2xl'
      body={
        <form id='csv-mapping-form' onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
          <div className='space-y-2'>
            <p>
              {importData?.filename || 'Your file'} · {importData?.totalRows ?? 0} rows
            </p>
            <p>
              Map the columns Kiwi needs. Only date, description, and amount are used.
            </p>
          </div>

          {warnings.length > 0 && (
            <div className='rounded-md border border-alert/40 bg-alert/10 p-3'>
              <ul className='list-disc space-y-1 pl-4'>
                {warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          <div className='flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface-muted p-3'>
            <div>
              <p className='font-medium'>Amount layout</p>
              <p className='text-small text-txt-muted'>
                Use one signed column, or separate debit and credit columns.
              </p>
            </div>
            <div className='inline-flex rounded-md border border-soft bg-canvas-card p-0.5'>
              {AMOUNT_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type='button'
                  onClick={() => handleAmountModeChange(mode.value)}
                  className={`rounded px-3 py-1.5 text-xs font-medium ${
                    amountMode === mode.value
                      ? 'bg-kiwi-primary text-white'
                      : 'text-txt-muted hover:bg-surface-muted'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {errors.root?.duplicate && (
            <div className='form-error' role='alert'>
              <p>{errors.root.duplicate.message}</p>
            </div>
          )}

          <div className='overflow-x-auto'>
            <table className='w-full min-w-xl text-left text-sm'>
              <thead>
                <tr className='eyebrow border-b border-soft'>
                  <th className='w-32 py-2 pr-3 font-semibold'>Transaction field</th>
                  <th className='py-2 pr-3 font-semibold'>CSV column</th>
                  <th className='w-60 py-2 font-semibold'>Column preview</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-soft'>
                <tr>
                  <th scope='row' className='py-3 pr-3 align-top font-medium'>
                    Date
                  </th>
                  <td className='py-3 pr-3 align-top'>
                    <ColumnSelect
                      id='csv-date-column'
                      label='Date column'
                      name='dateIndex'
                      control={control}
                      options={columnOptions}
                      onColumnChange={clearConflictingColumn}
                      rules={{ required: 'Select a date column' }}
                    />
                    {mapping.date?.ambiguous ? (
                      <div className='mt-2'>
                        <label className='text-small text-txt-muted' htmlFor='csv-date-format'>
                          Date order
                        </label>
                        <Controller
                          name='dateFormat'
                          control={control}
                          render={({ field }) => (
                            <Select
                              inputId='csv-date-format'
                              aria-label='Date order'
                              className='w-full'
                              classNamePrefix='filter-select'
                              options={AMBIGUOUS_DATE_FORMATS}
                              value={
                                AMBIGUOUS_DATE_FORMATS.find(
                                  (option) => option.value === field.value
                                ) ?? null
                              }
                              onChange={(option) => field.onChange(option?.value ?? '')}
                            />
                          )}
                        />
                        <p className='mt-1 text-small text-alert'>
                          Choose how dates are written in this file.
                        </p>
                      </div>
                    ) : (
                      <p className='mt-1 text-small text-txt-muted'>
                        Format: {watch('dateFormat')}
                      </p>
                    )}
                  </td>
                  <td className='py-3 align-top'>
                    <ColumnPreview column={findColumn(dateIndex)} />
                  </td>
                </tr>

                <tr>
                  <th scope='row' className='py-3 pr-3 align-top font-medium'>
                    Description
                  </th>
                  <td className='py-3 pr-3 align-top'>
                    <ColumnSelect
                      id='csv-description-column'
                      label='Description column'
                      name='descriptionIndex'
                      control={control}
                      options={columnOptions}
                      onColumnChange={clearConflictingColumn}
                      rules={{ required: 'Select a description column' }}
                    />
                  </td>
                  <td className='py-3 align-top'>
                    {descriptionIndex === '' ? (
                      <span className='text-txt-muted'>No memo</span>
                    ) : (
                      <ColumnPreview column={findColumn(descriptionIndex)} />
                    )}
                  </td>
                </tr>

                <tr>
                  <th scope='row' className='py-3 pr-3 align-top font-medium'>
                    Amount
                  </th>
                  <td className='py-3 pr-3 align-top'>
                    {amountMode === 'signed' ? (
                      <ColumnSelect
                        id='csv-amount-column'
                        label='Amount column'
                        name='amountIndex'
                        control={control}
                        options={columnOptions}
                        onColumnChange={clearConflictingColumn}
                        rules={{ required: 'Select an amount column' }}
                      />
                    ) : (
                      <div className='space-y-3'>
                        <div>
                          <label className='text-small text-txt-muted' htmlFor='csv-outgoing-column'>
                            Outgoing / debit
                          </label>
                          <ColumnSelect
                            id='csv-outgoing-column'
                            label='Outgoing amount column'
                            name='outgoingIndex'
                            control={control}
                            options={columnOptions}
                            onColumnChange={clearConflictingColumn}
                            rules={{
                              required: 'Select an outgoing column',
                              validate: (value) =>
                                value !== getValues('incomingIndex') ||
                                'Outgoing and incoming must differ',
                            }}
                          />
                        </div>
                        <div>
                          <label className='text-small text-txt-muted' htmlFor='csv-incoming-column'>
                            Incoming / payment
                          </label>
                          <ColumnSelect
                            id='csv-incoming-column'
                            label='Incoming amount column'
                            name='incomingIndex'
                            control={control}
                            options={columnOptions}
                            onColumnChange={clearConflictingColumn}
                            rules={{
                              required: 'Select an incoming column',
                              validate: (value) =>
                                value !== getValues('outgoingIndex') ||
                                'Outgoing and incoming must differ',
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </td>
                  <td className='py-3 align-top'>
                    {amountMode === 'signed' ? (
                      <ColumnPreview column={findColumn(amountIndex)} showTotal />
                    ) : (
                      <div className='space-y-3'>
                        <div>
                          <p className='text-small font-medium text-txt-muted'>Outgoing</p>
                          <ColumnPreview column={findColumn(outgoingIndex)} showTotal />
                        </div>
                        <div>
                          <p className='text-small font-medium text-txt-muted'>Incoming</p>
                          <ColumnPreview column={findColumn(incomingIndex)} showTotal />
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {strippedColumns.length > 0 && (
            <p className='text-small text-txt-muted'>
              {strippedColumns.length} column(s) hidden because they look like account numbers or transaction IDs.
            </p>
          )}

          {!isComplete && (
            <p className='text-small text-txt-muted'>
              Map every field with a different column to continue.
            </p>
          )}
        </form>
      }
      footer={
        <>
          <Button onClick={onBack} intent='subtle'>
            Back
          </Button>
          <Button type='submit' form='csv-mapping-form' disabled={!isComplete}>
            Continue
          </Button>
        </>
      }
    />
  );
}

export default CsvMappingStep;
