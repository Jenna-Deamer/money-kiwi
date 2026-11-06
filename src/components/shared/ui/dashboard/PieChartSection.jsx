import DashboardPieChart from '../dashboard/PieChart';
import { registrationColors } from '@/utils/data/investmentColors';
import { formatCurrency } from '@/utils/currencyHelper';

function DashboardPieChartSection({
  title,
  data,
  dataKey,
  valueLabel,
  nameKey = 'name',
  sumKey = 'sum',
  percentageKey = 'parentPercentage',
  childrenKey = 'children',
}) {
  return (
    <div className='card'>
      <div className='border-b border-soft pb-3 mb-4'>
        <h2>{title}</h2>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-2 gap-6 items-center'>
        <div className='flex items-center justify-center h-70'>
          <DashboardPieChart
            data={data}
            dataKey={dataKey}
            nameKey={nameKey}
            ariaLabel={title}
          />
        </div>

        <div className='h-full flex flex-col'>
          <h3 className='eyebrow mb-3 shrink-0'>
            {valueLabel}
          </h3>

          <div
            role='group'
            tabIndex={0}
            aria-label={`${title} ${valueLabel}`}
            className='space-y-4 overflow-y-auto max-h-100 pr-3 focus-primary rounded-sm'
          >
            {[...(data || [])]
              .sort((a, b) => b[sumKey] - a[sumKey])
              .map((category, index) => (
                <div key={index} className='space-y-2'>
                  <div className='flex items-center justify-between text-body font-bold gap-4'>
                    <div className='flex items-center gap-2.5 min-w-0'>
                      <span
                        className='w-3 h-3 rounded-full inline-block shrink-0'
                        style={{ backgroundColor: category.fill || category.color || registrationColors[category.registration] || '#ccc' }}
                      />

                      <span className='truncate'>
                        {category[nameKey]}
                      </span>
                    </div>

                    <div className='flex items-center justify-end gap-3 shrink-0 text-right'>

                      <span className='whitespace-nowrap'>
                        {formatCurrency(category[sumKey])}
                      </span>


                      <span className='text-small font-semibold min-w-16 text-right whitespace-nowrap'>
                        {category[percentageKey]}
                      </span>
                    </div>
                  </div>

                  {category[childrenKey]?.length > 0 && (
                    <div className='pl-5 space-y-1.5'>
                      {category[childrenKey].map((child, childIdx) => (
                        <div
                          key={childIdx}
                          className='flex items-center justify-between text-small gap-4'
                        >
                          <span className='text-txt-muted truncate'>
                            {child.name}
                          </span>

                          <div className='flex items-center justify-end gap-3 shrink-0 text-right'>
                            <span className='whitespace-nowrap'>
                              {formatCurrency(child.sum)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}


export default DashboardPieChartSection;
