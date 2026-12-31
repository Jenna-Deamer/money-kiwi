import { tv } from 'tailwind-variants';

export const modalStyles = tv({
  base: 'm-auto w-[calc(100vw-1.5rem)] sm:w-full rounded-xl p-4 sm:p-6 shadow-lg',
  variants: {
    size: {
      sm: 'max-w-sm',
      md: 'max-w-lg',
      lg: 'max-w-2xl',
      xl: 'max-w-3xl',
      '2xl': 'max-w-4xl',
      '3xl': 'max-w-[min(92vw,84rem)]',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});
