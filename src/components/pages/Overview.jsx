import { fetchOverviewTransactionData } from '@/utils/api/overview';
import { useEffect, useState } from 'react';
import { normalizeDateInputToLocalDate } from '@/utils/dateHelper';
import { formatCurrency } from '@/utils/currencyHelper';
import StatCard from '@/components/shared/ui/StatCard';
import { LoadingSpinner } from '@/components/shared/ui/LoadingSpinner';
import EmptyState from '@/components/shared/ui/EmptyState';

function Overview() {
  const now = new Date();
  const month = now.toLocaleString('default', { month: 'long' });
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isActive = true;

    fetchOverviewTransactionData()
      .then((response) => { if (isActive) setData(response); })
      .catch((error) => {
        console.error(error);
        if (isActive) setHasError(true);
      })
      .finally(() => { if (isActive) setIsLoading(false); });

    return () => { isActive = false; };
  }, []);

  if (isLoading) {
    return (
      <section>
        <h1>{month} Summary</h1>
        <LoadingSpinner />
      </section>
    );
  }

  if (hasError || !data) {
    return (
      <section>
        <h1>{month} Summary</h1>
        <EmptyState>
          <p className='text-txt-muted'>We couldn&apos;t load your summary. Please try again.</p>
        </EmptyState>
      </section>
    );
  }

  return (
    <section>
      <h1>{month} Summary</h1>

      <section className='grid sm:grid-cols-3 grid-cols-2 gap-4 mt-6'>
        <StatCard label='Earned' value={formatCurrency(data?.totals.income)} center />
        <StatCard
          label='Remainder'
          value={formatCurrency(data?.totals.cashflow)}
          center
          className='sm:order-0 order-3 sm:col-span-1 col-span-full'
        />
        <StatCard label='Spent' value={formatCurrency(data?.totals.expense)} center />
      </section>

      <section className='grid sm:grid-cols-2 grid-cols-1 gap-6 mt-6 items-start'>
        <div>
          <h2 className='mb-2'>Top Spending&nbsp;Categories</h2>
          <div className='card'>
            {data?.topExpenseCategories?.length ? (
              <ul className='divide-y divide-soft'>
                {data.topExpenseCategories.map((category) => (
                  <li key={category.id} className='flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0'>
                    <span className='flex items-center gap-3'>
                      <span
                        className='h-3 w-3 rounded-full shrink-0'
                        style={{ backgroundColor: category.color }}
                      ></span>
                      <span>{category.name}</span>
                    </span>
                    <span className='font-medium'>{formatCurrency(category.sum)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className='text-center py-4 text-txt-muted'>No expenses recorded yet this&nbsp;month</p>
            )}
          </div>

          <h2 className='mt-4 mb-2'>Total Saved &amp; Invested</h2>
          <div className='card'>
            <ul className='divide-y divide-soft'>
              <li className='flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0'><span>Saved</span> {formatCurrency(data?.totals.savingContributions)}</li>
              <li className='flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0'><span>Invested</span> {formatCurrency(data?.totals.investmentsContributions)}</li>
            </ul>
          </div>
        </div>

        <div>
          <h2 className='mb-2'>Upcoming Transactions</h2>
          <div className='card'>
            {data?.upcomingTransactions?.length ? (
              <ul className='divide-y divide-soft'>
                {data.upcomingTransactions.map((tx) => (
                  <li key={tx.id} className='flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0'>
                    <div className='flex flex-col'>
                      <span className='font-medium'>{tx.memo}</span>
                      <span className='text-small text-txt-muted'>
                        {normalizeDateInputToLocalDate(tx.date)?.toLocaleDateString('en-CA', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className='flex flex-col items-center gap-1'>
                      <span className='font-medium'>{formatCurrency(tx.amount)}</span>
                      <span className='badge border-soft bg-black/3'>{tx.type}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className='text-center py-4 text-txt-muted'>No upcoming transactions</p>
            )}
          </div>
        </div>
      </section>

    </section>
  );
}

export default Overview;
