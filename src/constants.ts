import { ShiftTemplate, FixedExpense } from './types';

export const DEFAULT_SHIFT_TEMPLATES: ShiftTemplate[] = [
  { id: 'day', name: 'Day Shift (8-8)', startTime: '08:00', endTime: '20:00' },
  { id: 'night', name: 'Night Shift (8-8)', startTime: '20:00', endTime: '08:00' },
];

export const DEFAULT_FIXED_EXPENSES: FixedExpense[] = [
  { id: 'rent', name: 'Rent', amount: 1200, category: 'Housing', dayOfMonth: 1, paidMonths: [] },
  { id: 'gym', name: 'Gym', amount: 50, category: 'Health', dayOfMonth: 5, paidMonths: [] },
  { id: 'insurance', name: 'Insurance', amount: 100, category: 'Bills', dayOfMonth: 15, paidMonths: [] },
];

export const CATEGORIES = ['Food', 'Fuel', 'Entertainment', 'Shopping', 'Health', 'Other'];
