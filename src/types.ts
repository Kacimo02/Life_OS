export interface ShiftTemplate {
  id: string;
  name: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
}

export interface Shift {
  id: string;
  date: string; // yyyy-MM-dd
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  templateId?: string;
}

export interface SleepBlock {
  id: string;
  date: string;
  wakeUp: string; // HH:mm
  bedtime: string; // HH:mm
}

export interface Task {
  id: string;
  title: string;
  type: 'fixed' | 'recurring' | 'flexible';
  date?: string; // For fixed tasks
  dayOfWeek?: number; // 0-6 for recurring (specific day)
  frequencyPerWeek?: number; // 1-7 for flexible tasks (e.g., 5 days a week)
  durationMinutes: number; // Duration in minutes
  canDoAtWork: boolean;
  completed: boolean; // For fixed tasks
  completedDates: string[]; // Track completion for recurring/flexible tasks (YYYY-MM-DD)
  createdAt: string; // ISO date string
  notes?: string;
}

export interface User {
  username: string;
  passwordHash: string;
  name?: string;
}

export interface Transaction {
  id: string;
  amount: number;
  description: string;
  date: string;
  category: string;
  type: 'income' | 'expense';
}

export interface FixedExpense {
  id: string;
  name: string;
  amount: number;
  category: string;
  dayOfMonth: number;
  paidMonths: string[]; // Array of "YYYY-MM"
}

export interface AppState {
  user?: User;
  shifts: Shift[];
  tasks: Task[];
  transactions: Transaction[];
  fixedExpenses: FixedExpense[];
  shiftTemplates: ShiftTemplate[];
  monthlyBudget: number;
  savingsTarget: number;
  budgetAddedMonths: string[]; // Array of "YYYY-MM"
  lastTopUpMonth: string; // "YYYY-MM"
}
