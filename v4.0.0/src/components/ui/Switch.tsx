import * as RadixSwitch from '@radix-ui/react-switch';
import { cn } from '@/lib/cn';

interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
}

export function Switch({ checked, onCheckedChange, disabled, id, ariaLabel }: SwitchProps) {
  return (
    <RadixSwitch.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-border-subtle transition-colors duration-150',
        'focus:outline-none focus:ring-2 focus:ring-accent/35',
        'data-[state=checked]:bg-accent data-[state=checked]:border-accent data-[state=unchecked]:bg-elevated',
        'disabled:cursor-not-allowed disabled:opacity-50'
      )}
    >
      <RadixSwitch.Thumb
        className={cn(
          'pointer-events-none block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150',
          'ltr:translate-x-1 ltr:data-[state=checked]:translate-x-6',
          'rtl:-translate-x-1 rtl:data-[state=checked]:-translate-x-6'
        )}
      />
    </RadixSwitch.Root>
  );
}
