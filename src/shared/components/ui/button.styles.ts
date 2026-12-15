import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        brand:
          'inset-ring inset-ring-brand-chrome-border bg-brand-chrome text-brand-accent hover:bg-brand-chrome-hover hover:text-brand-chrome-foreground hover:ring-2 hover:ring-brand-accent/50',
        secondary: 'border border-input text-foreground hover:bg-accent',
        muted: 'bg-muted text-foreground hover:bg-muted-hover active:bg-muted-hover',
        tertiary: 'text-foreground hover:bg-accent',
        link: 'text-primary hover:text-primary-hover',
      },
      size: {
        sm: 'h-8 px-3 text-sm',
        md: 'h-11 px-4 text-sm',
        lg: 'h-12 px-6 text-base',
        icon: 'size-11',
        'icon-md': 'size-10 shrink-0 p-0',
        'icon-sm': 'size-8 shrink-0 p-0',
        'icon-xs': 'size-7 shrink-0 p-0',
        xs: 'gap-1 px-1 py-1 text-xs',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);
