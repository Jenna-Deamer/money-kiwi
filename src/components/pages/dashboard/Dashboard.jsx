import DatePickerField from '../../shared/ui/form/DatePickerField';
import { useAccounts } from '@/hooks/useAccounts';
import { useCashflowAnalytics } from '@/hooks/useAnalytics';
import { useInvestmentsAnalytics } from '@/hooks/useAnalytics';
import { useOutletContext } from 'react-router';
import TabButtons from '@/components/shared/ui/buttons/TabButtons';
import { useState } from 'react';
import DashboardPieChartSection from '@/components/shared/ui/dashboard/PieChartSection';
import { LoadingSpinner } from '@/components/shared/ui/LoadingSpinner';
import EmptyState from '@/components/shared/ui/EmptyState';
import StatCard from '@/components/shared/ui/StatCard';
import { formatCurrency } from '@/utils/currencyHelper';

function Dashboard() {
  const { data: accounts, } = useAccounts();
  const [pickerRange, setPickerRange] = useOutletContext();
  const { data: cashflowData, isError: isCashflowError } = useCashflowAnalytics(pickerRange);
  const { data: investmentsData, isError: isInvestmentsError } = useInvestmentsAnalytics(pickerRange);

  const tabs = [
    { id: 'cashflow', label: 'Cashflow' },
    { id: 'investments', label: 'Investments' },
  ];
  const [activeTab, setActiveTab] = useState('cashflow');

  const hasAccounts = accounts && accounts.length > 0;
  const activeData = activeTab === 'cashflow' ? cashflowData : investmentsData;
  const isActiveError = activeTab === 'cashflow' ? isCashflowError : isInvestmentsError;

  if (!accounts) return <LoadingSpinner />;

  if (!activeData) {
    return (
      <section>
        <h1>Dashboard</h1>
        {isActiveError
          ? <EmptyState><p className='text-txt-muted'>We couldn&apos;t load your dashboard data. Please try again.</p></EmptyState>
          : <LoadingSpinner />}
      </section>
    );
  }

  return (
    <section>
      <div className='flex md:flex-row justify-between flex-col gap-2 items-center mb-6'>
        <h1>Dashboard</h1>
        {hasAccounts && <DatePickerField
          startDate={pickerRange[0]}
          endDate={pickerRange[1]}
          onChange={(update) => {
            setPickerRange(update);
          }}
        />}
      </div>

      <div className='flex justify-center items-center md:justify-start mb-6'>
        <TabButtons
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        /></div>

      {activeTab === 'cashflow' ?
        <div>
          <section>
            <h2 className='mb-2'>Summary</h2>
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
              <StatCard
                label='Net Remainder'
                value={formatCurrency(cashflowData?.totals.cashflow)}
                emphasis='lg'
                className='sm:col-span-2 lg:col-span-2'
              />
              <StatCard label='Earned' value={formatCurrency(cashflowData?.totals.income)} />
              <StatCard label='Spent' value={formatCurrency(cashflowData?.totals.expenseBeforeTransfers)} />
              <StatCard label='Saved' value={formatCurrency(cashflowData?.totals.savingContributions)} emphasis='sm' />
              <StatCard label='Invested' value={formatCurrency(cashflowData?.totals.investmentsContributions)} emphasis='sm' />
              <StatCard label='Transfers' value={formatCurrency(cashflowData?.totals.transfers)} emphasis='sm' />
              <StatCard label='Debt Payments' value={formatCurrency(cashflowData?.totals.liabilitiesPayments)} emphasis='sm' />
            </div>
          </section>


          <section className='mt-6'>
            {cashflowData?.categories.expenseCategories.length === 0 ? (
              <EmptyState>
                <p className='text-txt-muted'>No <b>expense</b> data found. Please try another date&nbsp;range.</p>
              </EmptyState>
            ) : (
              <DashboardPieChartSection
                data={cashflowData?.categories.expenseCategories}
                dataKey='sum'
                title='Expenses'
                valueLabel='Breakdown'
              />
            )}
          </section>

          <section className='mt-6'>
            {cashflowData?.categories.incomeCategories.length === 0 ? (
              <EmptyState>
                <p className='text-txt-muted'>No <b>income</b> data found. Please try another date&nbsp;range.</p>
              </EmptyState>
            ) : (
              <DashboardPieChartSection
                data={cashflowData?.categories.incomeCategories}
                dataKey='sum'
                title='Income'
                valueLabel='Breakdown'
              />
            )}
          </section>

        </div> : <></>
      }

      {activeTab === 'investments' ?
        <div>
          <section>
            <h2 className='mb-4'>Summary</h2>
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
              <StatCard
                label='Net Remainder'
                value={formatCurrency(investmentsData?.totals.net)}
                emphasis='lg'
                className='sm:col-span-2 lg:col-span-2'
              />
              <StatCard label='Invested' value={formatCurrency(investmentsData?.totals.contributions)} />
              <StatCard label='Withdrawn' value={formatCurrency(investmentsData?.totals.withdrawals)} />
            </div>
          </section>
          <section className='mt-6'>
            {investmentsData?.contributionsByRegistration.length === 0 ? (
              <EmptyState>
                <p className='text-txt-muted'>No <b>investment</b> data found. Please try another date&nbsp;range.</p>
              </EmptyState>
            ) : (
              <DashboardPieChartSection
                data={investmentsData?.contributionsByRegistration}
                dataKey='amount'
                nameKey='registration'
                sumKey='amount'
                percentageKey='parentPercentage'
                title='Investments by Registration'
                valueLabel='Breakdown'
              />
            )}
          </section>
          <section className='card mt-6'>
            {investmentsData?.accountActivity.length === 0 ? (
              <p className='text-center py-4 text-txt-muted'>
                No <b>account</b> data found. Please try another date&nbsp;range.
              </p>
            ) : (
              <div>
                <div className='border-b border-soft pb-3 mb-6'>
                  <h2>Account Activity Breakdown</h2>
                  <p className='text-txt-muted mt-1 text-small'>
                    Individual performance and flows across all accounts
                  </p>
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'>
                  {[...investmentsData.accountActivity]
                    .sort((a, b) => (a.registration || '').localeCompare(b.registration || ''))
                    .map((account) => (
                      < div
                        key={account.accountId}
                        className='border border-soft rounded-xl p-4 flex flex-col'
                      >
                        <div className='flex justify-between items-start mb-4 border-b border-soft pb-4'>
                          <div>
                            <div className='flex items-center gap-2 mb-1'>
                              <span className='eyebrow'>
                                {account.institution}
                              </span>
                              <span className='badge border-soft bg-black/3'>
                                {account.registration}
                              </span>
                            </div>
                            <h3>
                              {account.accountName}
                            </h3>
                          </div>
                          <div className='text-right'>
                            <p className='eyebrow'>
                              Net
                            </p>
                            <p className={`font-bold mt-0.5 text-metric-sm ${account.net >= 0 ? 'text-income' : 'text-expense'}`}>
                              {formatCurrency(account.net)}
                            </p>
                          </div>
                        </div>

                        <div className='grid grid-cols-2 gap-3 mt-auto'>
                          <div>
                            <p className='text-xs text-txt-muted mb-1'>Contributions</p>
                            <p className='font-semibold'>
                              {formatCurrency(account.contributions)}
                            </p>
                            <p className='text-xs text-income mt-1 font-medium'>
                              {account.contributionPercentage}% of total
                            </p>
                          </div>
                          <div>
                            <p className='text-xs text-txt-muted mb-1'>Withdrawals</p>
                            <p className='font-semibold'>
                              {formatCurrency(account.withdrawals)}
                            </p>
                            <p className='text-xs text-expense mt-1 font-medium'>
                              {account.withdrawalPercentage}% of total
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </section>
        </div> : <></>
      }
    </section>

  );
}

export default Dashboard;
