import type { ComponentProps, ReactElement } from 'react';
import * as RadixTooltip from '@radix-ui/react-tooltip';

type TooltipProps = Pick<ComponentProps<typeof RadixTooltip.Content>, 'side' | 'align'> & {
  children: ReactElement;
  content: string;
  shortcut?: string;
};

export function Tooltip({
  children,
  content,
  shortcut,
  side = 'bottom',
  align = 'center',
}: TooltipProps) {
  return (
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={12}
          className="z-35 inline-flex max-w-60 items-center gap-1 rounded-sm inset-ring inset-ring-guidance-border bg-guidance-surface px-2.5 py-1.5 text-[11px] leading-none font-semibold text-brand-chrome-foreground shadow-tooltip"
        >
          {content}
          {shortcut && <kbd className="text-[10px] text-brand-accent">{shortcut}</kbd>}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
