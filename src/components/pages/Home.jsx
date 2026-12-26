import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { demoSession } from '@/utils/api/auth';
import { toast } from 'sonner';
import LinkButton from '../shared/ui/buttons/LinkButton';
import Button from '../shared/ui/buttons/Button';
import {
  Landmark,
  Folders,
  Repeat,
  ChartBar,
  FileSpreadsheet,
  ArrowRight,
} from 'lucide-react';

const features = [
  {
    icon: Landmark,
    title: 'Accounts',
    body: 'All your accounts in one place.',
  },
  {
    icon: Folders,
    title: 'Categories',
    body: 'Colour-coded categories for your spending.',
  },
  {
    icon: Repeat,
    title: 'Recurring',
    body: 'Bills and paycheques added for you.',
  },
  {
    icon: FileSpreadsheet,
    title: 'CSV Imports',
    body: 'Skip manual entry with AI-powered CSV uploads.',
    featured: true,
    steps: ['Upload CSV', 'AI categorizes', 'Review & import'],
  },
  {
    icon: ChartBar,
    title: 'Dashboard',
    body: 'See your cash flow at a glance.',
  },
];

const howItWorks = [
  {
    step: '01',
    title: 'Set up your accounts',
    body: 'Add your chequing, savings, credit cards, and investments in minutes.',
  },
  {
    step: '02',
    title: 'Import or automate',
    body: 'Upload a bank CSV for AI categorization or set up recurring bills and paycheques.',
  },
  {
    step: '03',
    title: 'Track your cash flow',
    body: 'See exactly what you earned, spent, saved, and paid down each month.',
  },
];

function Home() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, login } = useAuth();
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/overview');
    }
  }, [isAuthenticated, isLoading, navigate]);

  const demoLogin = async () => {
    setIsDemoLoading(true);
    try {
      const response = await demoSession();
      login(response.token);
    } catch (error) {
      toast.error(error.message || 'Could not start the demo. Please try again.');
      setIsDemoLoading(false);
    }
  };

  return (
    <div className='mx-auto flex max-w-6xl flex-col gap-14 py-8 md:py-16'>
      {/* Hero */}
      <div className='mx-auto flex max-w-2xl flex-col items-center gap-6 text-center'>
        <div className='space-y-4'>
          <h1 className='text-4xl md:text-5xl'>Money Kiwi</h1>
          <p className='text-lg text-txt-main'>
            Track every account, upload CSVs with AI categorization, and see where your money goes,
            all without fighting spreadsheets.
          </p>
        </div>

        <div className='flex flex-col items-center gap-3'>
          <div className='flex flex-wrap items-center justify-center gap-3'>
            <LinkButton to='/sign-up' size='lg' rightIcon={<ArrowRight className='icon-md' />}>
              Get started
            </LinkButton>
            <Button
              intent='subtle'
              size='lg'
              isLoading={isDemoLoading}
              loadingText='Starting demo...'
              onClick={demoLogin}
            >
              Try demo
            </Button>
          </div>
          <p className='text-base text-txt-main'>
            Already have an account?{' '}
            <Link
              to='/login'
              className='rounded font-semibold text-kiwi-primary underline hover:text-kiwi-dark focus-primary'
            >
              Log in
            </Link>
          </p>
        </div>
      </div>

      {/* Features Bento Grid */}
      <div className='space-y-6'>
        <div className='text-center md:text-left'>
          <p className='text-small font-semibold uppercase tracking-wider text-kiwi-dark'>
            What&apos;s Inside
          </p>
          <h2 className='mt-1'>Everything you need to stay on top of your money</h2>
        </div>

        <div className='grid w-full gap-6 text-left sm:grid-cols-2 lg:grid-cols-3'>
          {features.map((feature) => (
            <div
              key={feature.title}
              className={`card-compact flex flex-col justify-between gap-4 border border-soft ${
                feature.featured ? 'sm:col-span-2' : ''
              }`}
            >
              <div className='space-y-3'>
                <span className='flex h-11 w-11 items-center justify-center rounded-lg bg-kiwi-soft text-kiwi-primary'>
                  <feature.icon aria-hidden='true' className='icon-lg' />
                </span>
                <h3>{feature.title}</h3>
                <p className='text-base text-txt-main'>{feature.body}</p>
              </div>

              {feature.steps && (
                <div className='flex flex-wrap items-center gap-2 border-t border-soft pt-3 text-small font-medium text-txt-main'>
                  {feature.steps.map((step, index) => (
                    <span key={step} className='inline-flex items-center gap-2'>
                      <span className='rounded-md border border-soft bg-canvas-bg px-3 py-1'>
                        {index + 1}. {step}
                      </span>
                      {index < feature.steps.length - 1 && (
                        <ArrowRight aria-hidden='true' className='icon-sm text-txt-main' />
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* How It Works */}
      <div className='space-y-6'>
        <div className='text-center md:text-left'>
          <p className='text-small font-semibold uppercase tracking-wider text-kiwi-dark'>
            How It Works
          </p>
          <h2 className='mt-1'>From raw bank exports to a clear monthly picture</h2>
        </div>

        <div className='grid gap-6 text-left md:grid-cols-3'>
          {howItWorks.map((item) => (
            <div key={item.step} className='card-compact space-y-2 border border-soft'>
              <span className='inline-block rounded-md bg-kiwi-soft px-2.5 py-1 text-small font-bold text-kiwi-dark'>
                {item.step}
              </span>
              <h3>{item.title}</h3>
              <p className='text-base text-txt-main'>{item.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Callout */}
      <div className='flex flex-col items-start justify-between gap-6 rounded-xl bg-nav-bg p-6 text-white shadow-sm md:flex-row md:items-center md:p-8'>
        <div className='space-y-2'>
          <h2 className='text-white'>Want to explore with sample data first?</h2>
          <p className='text-base text-white/95'>
            Launch a pre-filled demo account in one click with no sign-up required.
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-3'>
          <Button
            size='lg'
            isLoading={isDemoLoading}
            loadingText='Starting demo...'
            onClick={demoLogin}
            className='bg-canvas-card !text-kiwi-dark enabled:hover:bg-kiwi-soft focus-nav'
          >
            Try demo
          </Button>
          <LinkButton
            to='/sign-up'
            size='lg'
            className='border border-white/40 bg-white/10 !text-white hover:bg-white/20 focus-nav'
            rightIcon={<ArrowRight className='icon-md' />}
          >
            Create account
          </LinkButton>
        </div>
      </div>
    </div>
  );
}

export default Home;
