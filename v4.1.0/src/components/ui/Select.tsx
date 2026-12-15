import React from 'react';
import * as RadixSelect from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  colorDot?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  size?: 'sm' | 'md';
  ariaLabel?: string;
  id?: string;
  'data-testid'?: string;
}

const EMPTY_SENTINEL = '__DAYMARK_EMPTY__';

/**
 * Custom graphical Select built on Radix UI Primitives.
 * Replaces 100% of native OS <select> controls with portal collision handling,
 * full keyboard navigation, ARIA attributes, and RTL/LTR awareness.
 */
export function Select({
  value,
  onValueChange,
  options,
  placeholder = 'Select...',
  disabled = false,
  className,
  triggerClassName,
  size = 'md',
  ariaLabel,
  id,
  'data-testid': dataTestId,
}: SelectProps) {
  const normalizedValue = value === '' ? EMPTY_SENTINEL : value;
  const activeOption = options.find((o) => o.value === value);

  const handleChange = (next: string) => {
    onValueChange(next === EMPTY_SENTINEL ? '' : next);
  };

  return (
    <div className={cn('w-full', className)}>
      <RadixSelect.Root
        value={normalizedValue}
        onValueChange={handleChange}
        disabled={disabled}
      >
        <RadixSelect.Trigger
          id={id}
          aria-label={ariaLabel}
          data-testid={dataTestId}
          className={cn(
            'group flex w-full items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas text-text-main shadow-xs transition-all duration-150',
            'hover:border-border-strong hover:bg-surface/80',
            'focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-accent',
            'data-[state=open]:border-accent data-[state=open]:ring-2 data-[state=open]:ring-accent/25',
            'disabled:cursor-not-allowed disabled:opacity-50',
            size === 'sm' ? 'h-9 px-3 text-xs' : 'h-10 px-3.5 text-sm',
            triggerClassName
          )}
        >
          <span className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
            {activeOption?.colorDot && (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-surface"
                style={{ backgroundColor: activeOption.colorDot }}
              />
            )}
            {activeOption?.icon && (
              <span className="shrink-0 text-text-muted group-hover:text-accent transition-colors">
                {activeOption.icon}
              </span>
            )}
            <span className="min-w-0 flex-1 truncate text-start">
              <RadixSelect.Value placeholder={placeholder}>
                {activeOption ? (
                  <span className="font-medium">{activeOption.label}</span>
                ) : (
                  <span className="text-text-muted">{placeholder}</span>
                )}
              </RadixSelect.Value>
            </span>
          </span>
          <span className="flex items-center gap-1.5 shrink-0">
            {activeOption?.badge && (
              <span className="px-1.5 py-0.5 rounded-md bg-elevated text-[10px] font-mono font-bold text-text-muted shrink-0 leading-none">
                {activeOption.badge}
              </span>
            )}
            <RadixSelect.Icon asChild>
              <ChevronDown className="w-4 h-4 shrink-0 text-text-muted transition-transform duration-150 group-data-[state=open]:rotate-180 group-data-[state=open]:text-accent" />
            </RadixSelect.Icon>
          </span>
        </RadixSelect.Trigger>

        <RadixSelect.Portal>
          <RadixSelect.Content
            position="popper"
            sideOffset={6}
            collisionPadding={12}
            className={cn(
              'dm-popover-content z-[100] min-w-[var(--radix-select-trigger-width)] max-w-[min(360px,calc(100vw-24px))] overflow-hidden',
              'rounded-xl border border-border-strong bg-overlay backdrop-blur-md text-text-main shadow-popover'
            )}
          >
            <RadixSelect.ScrollUpButton className="flex items-center justify-center py-1 text-text-muted bg-surface/80">
              <ChevronUp className="w-3.5 h-3.5" />
            </RadixSelect.ScrollUpButton>

            <RadixSelect.Viewport className="p-1.5 max-h-72 overflow-y-auto">
              {options.map((option) => {
                const itemVal = option.value === '' ? EMPTY_SENTINEL : option.value;
                return (
                  <RadixSelect.Item
                    key={itemVal}
                    value={itemVal}
                    disabled={option.disabled}
                    className={cn(
                      'relative flex w-full cursor-pointer select-none items-center justify-between gap-2.5 rounded-lg py-2 ps-3 pe-8 text-start outline-none transition-colors duration-100',
                      'data-[highlighted]:bg-accent-soft data-[highlighted]:text-accent',
                      'data-[state=checked]:bg-accent-soft/80 data-[state=checked]:font-semibold data-[state=checked]:text-accent',
                      'data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
                      size === 'sm' ? 'text-xs' : 'text-[13px]'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {option.colorDot && (
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: option.colorDot }}
                        />
                      )}
                      {option.icon && <span className="shrink-0">{option.icon}</span>}
                      <div className="min-w-0 flex-1 truncate">
                        <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                        {option.description && (
                          <div className="text-[11px] font-normal text-text-muted truncate mt-0.5">
                            {option.description}
                          </div>
                        )}
                      </div>
                      {option.badge && (
                        <span className="px-1.5 py-0.5 rounded-md bg-elevated text-[10px] font-mono font-bold text-text-muted shrink-0 leading-none">
                          {option.badge}
                        </span>
                      )}
                    </div>

                    <RadixSelect.ItemIndicator className="absolute end-2.5 flex items-center justify-center text-accent">
                      <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                );
              })}
            </RadixSelect.Viewport>

            <RadixSelect.ScrollDownButton className="flex items-center justify-center py-1 text-text-muted bg-surface/80">
              <ChevronDown className="w-3.5 h-3.5" />
            </RadixSelect.ScrollDownButton>
          </RadixSelect.Content>
        </RadixSelect.Portal>
      </RadixSelect.Root>
    </div>
  );
}
