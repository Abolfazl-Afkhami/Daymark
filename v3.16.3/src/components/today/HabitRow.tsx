// src/components/today/HabitRow.tsx
import React from 'react';
import { HabitCheckItem } from '@/components/habits/HabitCheckItem';
import { logHabitAction } from '@/application/actions/habit-actions';

interface HabitRowProps {
  id: string;
  name: string;
  categoryName: string;
  colorHex: string;
  streak: number;
  habitType: 'BINARY' | 'QUANTITATIVE';
  targetValue?: number | null;
  targetUnit?: string | null;
  currentValue?: number;
  initialCompleted?: boolean;
  status?: 'COMPLETED' | 'PARTIAL' | 'SKIPPED' | 'MISSED' | 'UNLOGGED';
  onRefresh?: () => void;
}

export function HabitRow({
  id,
  name,
  categoryName,
  colorHex,
  streak,
  habitType,
  targetValue,
  targetUnit,
  currentValue = 0,
  initialCompleted = false,
  status,
  onRefresh,
}: HabitRowProps) {
  const currentStatus =
    status || (initialCompleted ? 'COMPLETED' : currentValue > 0 ? 'PARTIAL' : 'UNLOGGED');

  const handleLog = async (
    habitId: string,
    nextStatus: 'COMPLETED' | 'PARTIAL' | 'SKIPPED',
    val: number
  ) => {
    const res = await logHabitAction(habitId, nextStatus, val);
    onRefresh?.();
    return res;
  };

  return (
    <HabitCheckItem
      id={id}
      name={name}
      categoryName={categoryName}
      categoryColor={colorHex}
      habitType={habitType}
      targetValue={targetValue ?? null}
      targetUnit={targetUnit ?? null}
      currentValue={currentValue}
      currentStatus={currentStatus}
      currentStreak={streak}
      onLogHabit={handleLog}
    />
  );
}
