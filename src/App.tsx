/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Home, 
  Calendar, 
  Wallet, 
  Settings as SettingsIcon, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle, 
  AlertCircle,
  TrendingUp,
  Moon,
  Sun,
  Clock,
  History,
  Pencil,
  Trash,
  Activity,
  Lock,
  User as UserIcon,
  ChevronRight,
  ChevronLeft,
  LogOut
} from 'lucide-react';
import { 
  format, 
  addHours, 
  subHours, 
  startOfMonth, 
  endOfMonth, 
  differenceInDays, 
  isSameDay, 
  parseISO, 
  startOfWeek, 
  addDays, 
  isAfter, 
  isBefore,
  setHours,
  setMinutes,
  isWithinInterval
} from 'date-fns';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  ReferenceLine
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { 
  Shift, 
  ShiftTemplate, 
  Task, 
  Transaction, 
  FixedExpense, 
  AppState,
  SleepBlock
} from './types.ts';
import { 
  DEFAULT_SHIFT_TEMPLATES, 
  DEFAULT_FIXED_EXPENSES, 
  CATEGORIES 
} from './constants.ts';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Storage Helper ---
const STORAGE_KEY = 'life_os_state_v4';

const loadState = (): AppState => {
  const saved = localStorage.getItem(STORAGE_KEY);
  const now = new Date();
  const currentMonth = format(now, 'yyyy-MM');

  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      // Migration: add 'expense' type to existing transactions
      if (parsed.transactions) {
        parsed.transactions = parsed.transactions.map((t: any) => ({
          ...t,
          type: t.type || 'expense'
        }));
      }
      // Migration: add new fields if missing
      if (parsed.savingsTarget === undefined) parsed.savingsTarget = 500;
      if (parsed.monthlyBudget === undefined) parsed.monthlyBudget = parsed.monthlyIncome || 3000;
      if (parsed.budgetAddedMonths === undefined) parsed.budgetAddedMonths = [];
      if (parsed.lastTopUpMonth === undefined) parsed.lastTopUpMonth = currentMonth;
      if (parsed.fixedExpenses) {
        parsed.fixedExpenses = parsed.fixedExpenses.map((e: any) => ({
          ...e,
          dayOfMonth: e.dayOfMonth || 1,
          paidMonths: e.paidMonths || []
        }));
      }
      if (parsed.tasks) {
        parsed.tasks = parsed.tasks.map((t: any) => ({
          ...t,
          completedDates: t.completedDates || [],
          durationMinutes: t.durationMinutes || 30,
          createdAt: t.createdAt || new Date().toISOString()
        }));
      }
      return parsed;
    } catch (e) {
      console.error('Failed to parse state', e);
    }
  }
  return {
    shifts: [],
    tasks: [],
    transactions: [],
    fixedExpenses: DEFAULT_FIXED_EXPENSES,
    shiftTemplates: DEFAULT_SHIFT_TEMPLATES,
    monthlyBudget: 3000,
    savingsTarget: 500,
    budgetAddedMonths: [],
    lastTopUpMonth: currentMonth,
  };
};

// --- Sub-Components ---

function AuthView({ 
  state, 
  setState, 
  onLogin 
}: { 
  state: AppState; 
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onLogin: () => void;
}) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleAuth = () => {
    if (!username || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (isLogin) {
      if (state.user && state.user.username === username && state.user.passwordHash === password) {
        onLogin();
      } else {
        setError('Invalid username or password');
      }
    } else {
      setState(prev => ({
        ...prev,
        user: { username, passwordHash: password }
      }));
      onLogin();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="glass p-8 rounded-[32px] w-full max-w-md space-y-6 border border-white/10 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/30">
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Life OS</h1>
          <p className="text-zinc-500">{isLogin ? 'Welcome back' : 'Create your account'}</p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] text-zinc-500 uppercase font-bold ml-1">Username</label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input 
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 pl-10 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Enter username"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-zinc-500 uppercase font-bold ml-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 pl-10 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Enter password"
              />
            </div>
          </div>

          {error && <p className="text-red-400 text-xs text-center font-medium">{error}</p>}

          <button 
            onClick={handleAuth}
            className="w-full bg-indigo-600 hover:bg-indigo-500 p-4 rounded-xl font-bold transition-all shadow-lg shadow-indigo-600/20"
          >
            {isLogin ? 'Login' : 'Sign Up'}
          </button>

          <button 
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="w-full text-zinc-500 hover:text-white text-sm transition-colors"
          >
            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Login"}
          </button>

          <div className="pt-4 border-t border-white/5">
            <button 
              onClick={() => {
                if (confirm('This will delete ALL data, including your account. Are you sure?')) {
                  localStorage.removeItem(STORAGE_KEY);
                  window.location.reload();
                }
              }}
              className="w-full text-zinc-600 hover:text-red-400/60 text-[10px] uppercase font-bold tracking-widest transition-colors"
            >
              Reset Entire Application
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TaskInsightsView({ 
  state 
}: { 
  state: AppState;
}) {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const selectedTask = useMemo(() => 
    state.tasks.find(t => t.id === selectedTaskId),
    [state.tasks, selectedTaskId]
  );

  const taskStats = useMemo(() => {
    if (!selectedTask) return null;
    
    const created = parseISO(selectedTask.createdAt);
    const now = new Date();
    const daysSince = differenceInDays(now, created) + 1;
    const completions = (selectedTask.completedDates || []).length + (selectedTask.type === 'fixed' && selectedTask.completed ? 1 : 0);
    
    // Last 30 days
    const last30Days = Array.from({ length: 30 }).map((_, i) => {
      const d = subHours(now, (29 - i) * 24);
      const dateStr = format(d, 'yyyy-MM-dd');
      return {
        date: format(d, 'MMM dd'),
        completed: (selectedTask.completedDates || []).includes(dateStr) || (selectedTask.type === 'fixed' && selectedTask.date === dateStr && selectedTask.completed)
      };
    });

    return {
      daysSince,
      completions,
      last30Days
    };
  }, [selectedTask]);

  if (selectedTask && taskStats) {
    return (
      <div className="space-y-6 pb-24 animate-in slide-in-from-right-4 duration-500">
        <button 
          onClick={() => setSelectedTaskId(null)}
          className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="text-sm font-bold uppercase tracking-widest">Back to List</span>
        </button>

        <div className="glass p-6 rounded-[32px] space-y-4 border border-indigo-500/20">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">{selectedTask.title}</h2>
            <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-1 rounded-full uppercase font-bold">
              {selectedTask.type}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
              <p className="text-[10px] text-zinc-500 uppercase font-bold">Total Completions</p>
              <p className="text-2xl font-bold text-emerald-400">{taskStats.completions}</p>
            </div>
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
              <p className="text-[10px] text-zinc-500 uppercase font-bold">Days Tracked</p>
              <p className="text-2xl font-bold text-indigo-400">{taskStats.daysSince}</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] text-zinc-500 uppercase font-bold ml-1">Last 30 Days Activity</p>
            <div className="grid grid-cols-10 gap-1">
              {taskStats.last30Days.map((day, i) => (
                <div 
                  key={i}
                  className={cn(
                    "aspect-square rounded-sm transition-all",
                    day.completed ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]" : "bg-white/5"
                  )}
                  title={day.date}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] text-zinc-500 uppercase font-bold ml-1">History Log</p>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
              {(selectedTask.completedDates || []).sort((a, b) => b.localeCompare(a)).map(date => (
                <div key={date} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-sm font-medium">{format(parseISO(date), 'EEEE, MMMM do')}</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
              ))}
              {(selectedTask.completedDates || []).length === 0 && (
                <p className="text-center text-zinc-500 text-sm py-4 italic">No completion history yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24 animate-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-3xl font-bold tracking-tight">Task Insights</h2>
      
      <div className="grid gap-3">
        {state.tasks.map(task => {
          const completions = (task.completedDates || []).length + (task.type === 'fixed' && task.completed ? 1 : 0);
          return (
            <button 
              key={task.id}
              onClick={() => setSelectedTaskId(task.id)}
              className="glass p-5 rounded-[24px] flex items-center justify-between hover:bg-white/10 transition-all border border-white/5 group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                  <Activity className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="font-bold text-lg">{task.title}</p>
                  <p className="text-[10px] text-zinc-500 uppercase font-bold">{completions} total completions</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-zinc-500 group-hover:translate-x-1 transition-transform" />
            </button>
          );
        })}
        {state.tasks.length === 0 && (
          <div className="text-center py-12 glass rounded-[32px] border border-dashed border-white/10">
            <Activity className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500">No tasks found to analyze</p>
          </div>
        )}
      </div>
    </div>
  );
}

function HomeView({ 
  state, 
  monthlyIncome,
  monthlySavings,
  monthlyCredit,
  dailyCredit, 
  accumulativeBudget,
  dailySchedule,
  currentShift, 
  scheduleWarning, 
  toggleTask,
  setActiveTab
}: { 
  state: AppState; 
  monthlyIncome: number;
  monthlySavings: number;
  monthlyCredit: number;
  dailyCredit: number; 
  accumulativeBudget: number;
  dailySchedule: { plan: any[], pendingTasks: Task[] };
  currentShift: Shift | undefined; 
  scheduleWarning: boolean; 
  toggleTask: (id: string) => void; 
  setActiveTab: (tab: any) => void;
}) {
  const now = new Date();
  const todayStr = format(now, 'yyyy-MM-dd');
  const dayOfWeek = now.getDay();

  const todayTasks = state.tasks.filter(t => {
    if (t.type === 'fixed' && t.date) {
      return isSameDay(parseISO(t.date), now);
    }
    if (t.type === 'recurring' && t.dayOfWeek !== undefined) {
      return t.dayOfWeek === dayOfWeek;
    }
    if (t.type === 'flexible' && t.frequencyPerWeek) {
      const startOfWk = startOfWeek(now);
      const endOfWk = addDays(startOfWk, 6);
      const completedThisWeek = (t.completedDates || []).filter(d => {
        const date = parseISO(d);
        return date >= startOfWk && date <= endOfWk;
      }).length;
      // If not completed today and still need to reach frequency
      return !(t.completedDates || []).includes(todayStr) && completedThisWeek < t.frequencyPerWeek;
    }
    return false;
  }).filter(t => {
    if (currentShift && !t.canDoAtWork) return false;
    return true;
  });

  const isCompleted = (task: Task) => {
    if (task.type === 'fixed') return task.completed;
    return (task.completedDates || []).includes(todayStr);
  };

  return (
    <div className="space-y-6 pb-24 animate-in fade-in duration-500">
      {scheduleWarning && (
        <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-2xl flex items-center gap-3 text-red-200">
          <AlertCircle className="w-6 h-6" />
          <p className="text-sm font-medium">Schedule Missing! Add shifts for next week.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass p-6 rounded-3xl space-y-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Wallet className="w-12 h-12" />
          </div>
          <p className="text-zinc-400 text-sm font-medium uppercase tracking-wider">Monthly Income</p>
          <h2 className="text-4xl font-bold tracking-tight text-indigo-400">
            ${monthlyIncome.toFixed(2)}
          </h2>
          <div className="flex items-center gap-2 mt-2">
            <span className={cn(
              "text-xs font-bold px-2 py-0.5 rounded-full",
              monthlyCredit < 0 ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400"
            )}>
              Monthly Credit: ${monthlyCredit.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="glass p-6 rounded-3xl space-y-4">
          <div className="space-y-1">
            <p className="text-zinc-400 text-sm font-medium uppercase tracking-wider">Projected Savings</p>
            <div className="flex items-end gap-2">
              <h2 className={cn(
                "text-2xl font-bold",
                monthlySavings >= 0 ? "text-emerald-400" : "text-amber-400"
              )}>
                ${monthlySavings.toFixed(0)}
              </h2>
              <p className="text-xs text-zinc-500 mb-1">/ Month</p>
            </div>
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden mt-2">
              <div 
                className="h-full bg-indigo-500 transition-all duration-1000"
                style={{ width: `${Math.min(100, Math.max(0, (monthlySavings / state.savingsTarget) * 100))}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {currentShift ? (
                <>
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  <p className="text-xs font-bold uppercase text-emerald-400 tracking-tighter">On Shift</p>
                </>
              ) : (
                <>
                  <div className="w-2 h-2 bg-zinc-600 rounded-full" />
                  <p className="text-xs font-bold uppercase text-zinc-500 tracking-tighter">Off Duty</p>
                </>
              )}
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-zinc-500 uppercase">Daily: ${dailyCredit.toFixed(2)}</p>
              <p className={cn(
                "text-[10px] font-bold uppercase",
                accumulativeBudget >= 0 ? "text-indigo-400" : "text-red-400"
              )}>
                Acc. Budget: ${accumulativeBudget.toFixed(0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <Clock className="w-5 h-5 text-indigo-400" />
          Today's Smart Plan
        </h3>
        <div className="glass p-6 rounded-3xl space-y-4">
          {dailySchedule.plan.map((item, i) => (
            <div key={i} className="flex items-center gap-4 relative">
              {i !== dailySchedule.plan.length - 1 && (
                <div className="absolute left-[11px] top-6 bottom-[-16px] w-[2px] bg-white/5" />
              )}
              <div className={cn(
                "w-6 h-6 rounded-full border-2 border-zinc-800 flex items-center justify-center z-10",
                item.type === 'work' ? "bg-indigo-600 border-indigo-400" : 
                item.type === 'sleep' ? "bg-amber-600 border-amber-400" : "bg-zinc-700"
              )}>
                {item.type === 'sleep' ? <Moon className="w-3 h-3 text-white" /> : <Clock className="w-3 h-3 text-white" />}
              </div>
              <div className="flex-1 flex items-center justify-between">
                <p className="font-bold text-sm">{item.label}</p>
                <p className="text-xs font-bold text-zinc-500">{item.time}</p>
              </div>
            </div>
          ))}
          {dailySchedule.plan.length === 0 && (
            <p className="text-zinc-500 text-center py-4 italic text-sm">No fixed schedule for today. Use your free time wisely!</p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-indigo-400" />
            Priority Tasks
          </h3>
          <button 
            onClick={() => setActiveTab('tasks')}
            className="text-xs text-indigo-400 font-bold uppercase hover:underline"
          >
            View All
          </button>
        </div>
        <div className="space-y-2">
          {todayTasks.slice(0, 5).map(task => (
            <div 
              key={task.id} 
              onClick={() => toggleTask(task.id)}
              className="glass p-4 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-white/10 transition-colors"
            >
              <div className="flex items-center gap-3">
                {isCompleted(task) ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <Circle className="w-5 h-5 text-zinc-600" />
                )}
                <div className="flex flex-col">
                  <span className={cn(
                    "font-medium",
                    isCompleted(task) && "line-through text-zinc-500"
                  )}>
                    {task.title}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-bold uppercase">
                    {task.durationMinutes}m • {task.type}
                  </span>
                </div>
              </div>
            </div>
          ))}
          {todayTasks.length === 0 && (
            <p className="text-zinc-500 text-center py-8 italic">No tasks for now. Enjoy the peace!</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ScheduleView({ 
  state, 
  addShift, 
  deleteShift, 
  calculateSleep 
}: { 
  state: AppState; 
  addShift: (date: string, startTime: string, endTime: string, templateId?: string) => void; 
  deleteShift: (id: string) => void; 
  calculateSleep: (shift: Shift) => SleepBlock; 
}) {
  const [showAddShift, setShowAddShift] = useState(false);
  const [newShiftDate, setNewShiftDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedTemplate, setSelectedTemplate] = useState(state.shiftTemplates[0].id);

  const handleAddShift = () => {
    const template = state.shiftTemplates.find(t => t.id === selectedTemplate);
    if (template) {
      addShift(newShiftDate, template.startTime, template.endTime, template.id);
      setShowAddShift(false);
    }
  };

  return (
    <div className="space-y-6 pb-24 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Schedule</h2>
        <button 
          onClick={() => setShowAddShift(true)}
          className="p-3 bg-indigo-600 hover:bg-indigo-500 rounded-2xl transition-all shadow-lg shadow-indigo-500/20"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {showAddShift && (
        <div className="glass p-6 rounded-3xl space-y-4 animate-in zoom-in-95 duration-200">
          <h3 className="font-bold text-lg">Add New Shift</h3>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs text-zinc-400 uppercase font-bold">Date</label>
              <input 
                type="date" 
                value={newShiftDate}
                onChange={(e) => setNewShiftDate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-zinc-400 uppercase font-bold">Template</label>
              <select 
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {state.shiftTemplates.map(t => (
                  <option key={t.id} value={t.id} className="bg-zinc-900">{t.name}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <button 
                onClick={handleAddShift}
                className="flex-1 bg-indigo-600 p-3 rounded-xl font-bold"
              >
                Save Shift
              </button>
              <button 
                onClick={() => setShowAddShift(false)}
                className="flex-1 bg-white/5 p-3 rounded-xl font-bold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {state.shifts.sort((a, b) => a.date.localeCompare(b.date)).map(shift => {
          const sleep = calculateSleep(shift);
          return (
            <div key={shift.id} className="space-y-2">
              <div className="glass p-5 rounded-3xl flex items-center justify-between border-l-4 border-l-indigo-500">
                <div className="space-y-1">
                  <p className="text-xs text-indigo-400 font-bold uppercase tracking-widest">
                    {format(parseISO(shift.date), 'EEEE, MMM do')}
                  </p>
                  <h4 className="text-xl font-bold flex items-center gap-2">
                    <Clock className="w-5 h-5 text-zinc-400" />
                    {shift.startTime} - {shift.endTime}
                  </h4>
                </div>
                <button 
                  onClick={() => deleteShift(shift.id)}
                  className="p-2 text-zinc-500 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
              
              <div className="ml-4 glass p-4 rounded-2xl flex items-center gap-4 bg-indigo-500/5 border-l-4 border-l-amber-400/50">
                <Moon className="w-5 h-5 text-amber-400" />
                <div className="flex-1">
                  <p className="text-[10px] text-amber-400/80 font-bold uppercase">Sleep Schedule</p>
                  <div className="flex items-center gap-4 text-sm font-medium">
                    <span className="flex items-center gap-1">
                      <Moon className="w-3 h-3" /> Bed: {sleep.bedtime}
                    </span>
                    <span className="flex items-center gap-1">
                      <Sun className="w-3 h-3" /> Wake: {sleep.wakeUp}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {state.shifts.length === 0 && (
          <div className="text-center py-12 space-y-4">
            <Calendar className="w-12 h-12 text-zinc-700 mx-auto" />
            <p className="text-zinc-500 italic">No shifts scheduled yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function WalletView({ 
  state, 
  monthlyIncome,
  monthlySavings,
  monthlyCredit,
  dailyCredit, 
  accumulativeBudget,
  budgetHistory,
  addTransaction, 
  payFixedExpense,
  walletSubTab,
  setWalletSubTab,
  setState
}: { 
  state: AppState; 
  monthlyIncome: number;
  monthlySavings: number;
  monthlyCredit: number;
  dailyCredit: number; 
  accumulativeBudget: number;
  budgetHistory: any[];
  addTransaction: (amount: number, description: string, category: string, type: 'income' | 'expense') => void; 
  payFixedExpense: (id: string) => void;
  walletSubTab: 'dashboard' | 'history' | 'settings';
  setWalletSubTab: (tab: 'dashboard' | 'history' | 'settings') => void;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
}) {
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState(CATEGORIES[0]);
  const [type, setType] = useState<'income' | 'expense'>('expense');

  const [newFixedName, setNewFixedName] = useState('');
  const [newFixedAmount, setNewFixedAmount] = useState('');
  const [newFixedDay, setNewFixedDay] = useState('1');

  const handleAddTransaction = () => {
    if (!amount || isNaN(Number(amount))) return;
    addTransaction(Number(amount), desc, cat, type);
    setAmount('');
    setDesc('');
  };

  const addFixedExpense = () => {
    if (!newFixedName || !newFixedAmount) return;
    const newExpense: FixedExpense = {
      id: Math.random().toString(36).substr(2, 9),
      name: newFixedName,
      amount: Number(newFixedAmount),
      category: 'Bills',
      dayOfMonth: Number(newFixedDay),
      paidMonths: [],
    };
    setState(prev => ({ ...prev, fixedExpenses: [...prev.fixedExpenses, newExpense] }));
    setNewFixedName('');
    setNewFixedAmount('');
  };

  const deleteFixedExpense = (id: string) => {
    setState(prev => ({ ...prev, fixedExpenses: prev.fixedExpenses.filter(e => e.id !== id) }));
  };

  const savingsHistory = useMemo(() => {
    const months: Record<string, { income: number, expense: number }> = {};
    
    state.transactions.forEach(t => {
      const month = t.date.substring(0, 7); // YYYY-MM
      if (!months[month]) months[month] = { income: 0, expense: 0 };
      if (t.type === 'income') months[month].income += t.amount;
      else months[month].expense += t.amount;
    });

    return Object.entries(months)
      .sort((a, b) => b[0].localeCompare(a[0])) // Newest first
      .map(([month, data]) => ({
        month,
        savings: data.income - data.expense,
        target: state.savingsTarget,
        reached: (data.income - data.expense) >= state.savingsTarget
      }));
  }, [state.transactions, state.savingsTarget]);

  const chartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = subHours(new Date(), (6 - i) * 24);
      const dateStr = format(d, 'yyyy-MM-dd');
      const spent = state.transactions
        .filter(t => t.date === dateStr && t.type === 'expense')
        .reduce((acc, t) => acc + t.amount, 0);
      const earned = state.transactions
        .filter(t => t.date === dateStr && t.type === 'income')
        .reduce((acc, t) => acc + t.amount, 0);
      return { name: format(d, 'EEE'), spent, earned };
    });
    return last7Days;
  }, [state.transactions]);

  const currentMonth = format(new Date(), 'yyyy-MM');
  const unpaidFixed = state.fixedExpenses.filter(e => !e.paidMonths.includes(currentMonth));
  const budgetConfirmed = state.budgetAddedMonths.includes(currentMonth);
  
  const totalSpentThisMonth = state.transactions
    .filter(t => t.date.startsWith(currentMonth) && t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
    
  const savingsProgress = Math.min(100, Math.max(0, (monthlySavings / state.savingsTarget) * 100));
  const budgetProgress = Math.min(100, (totalSpentThisMonth / state.monthlyBudget) * 100);

  return (
    <div className="space-y-6 pb-24 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Wallet</h2>
        <div className="flex bg-white/5 p-1 rounded-xl">
          <button 
            onClick={() => setWalletSubTab('dashboard')}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
              walletSubTab === 'dashboard' ? "bg-indigo-600 text-white" : "text-zinc-500"
            )}
          >
            Dashboard
          </button>
          <button 
            onClick={() => setWalletSubTab('history')}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
              walletSubTab === 'history' ? "bg-indigo-600 text-white" : "text-zinc-500"
            )}
          >
            History
          </button>
          <button 
            onClick={() => setWalletSubTab('settings')}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
              walletSubTab === 'settings' ? "bg-indigo-600 text-white" : "text-zinc-500"
            )}
          >
            Settings
          </button>
        </div>
      </div>

      {walletSubTab === 'dashboard' ? (
        <>
          {/* Discipline & Balance Dashboard */}
          <div className="glass p-6 rounded-3xl space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">Monthly Income</p>
                <p className="text-2xl font-bold text-indigo-400">
                  ${monthlyIncome.toFixed(2)}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">Monthly Savings</p>
                <p className={cn(
                  "text-2xl font-bold",
                  monthlySavings >= 0 ? "text-emerald-400" : "text-amber-400"
                )}>
                  ${monthlySavings.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-end">
                <div className="space-y-1">
                  <p className="text-[10px] text-zinc-500 uppercase font-bold">Monthly Credit (Budget)</p>
                  <p className={cn(
                    "text-3xl font-bold",
                    monthlyCredit >= 0 ? "text-emerald-400" : "text-red-400"
                  )}>
                    ${monthlyCredit.toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-zinc-500 uppercase font-bold">Daily Credit</p>
                  <p className="text-lg font-bold text-zinc-300">${dailyCredit.toFixed(2)}</p>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] uppercase font-bold">
                  <span className="text-zinc-500">Budget Usage</span>
                  <span className={budgetProgress > 90 ? "text-red-400" : "text-zinc-400"}>
                    {budgetProgress.toFixed(0)}%
                  </span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className={cn(
                      "h-full transition-all duration-1000",
                      budgetProgress > 90 ? "bg-red-500" : "bg-emerald-500"
                    )}
                    style={{ width: `${budgetProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
              <div className="space-y-1">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">Accumulative Budget</p>
                <p className={cn(
                  "text-xl font-bold",
                  accumulativeBudget >= 0 ? "text-indigo-400" : "text-red-400"
                )}>
                  ${accumulativeBudget.toFixed(2)}
                </p>
              </div>
              <div className="space-y-1 text-right">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">Budget Status</p>
                <p className={cn(
                  "text-xs font-bold px-2 py-1 rounded-lg inline-block",
                  monthlyCredit >= 0 ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                )}>
                  {monthlyCredit >= 0 ? 'ON TRACK' : 'OVER BUDGET'}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Savings Target: ${state.savingsTarget}</span>
                <span className="font-bold text-indigo-400">{savingsProgress.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-500 transition-all duration-1000"
                  style={{ width: `${savingsProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Actions: Fixed Expenses */}
          <div className="space-y-3">
            {unpaidFixed.map(exp => (
              <div key={exp.id} className="glass p-4 rounded-2xl flex items-center justify-between border border-amber-500/20">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-500/20 rounded-xl">
                    <AlertCircle className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">{exp.name}</p>
                    <p className="text-[10px] text-zinc-500 uppercase">Due: Day {exp.dayOfMonth}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-sm">${exp.amount}</span>
                  <button 
                    onClick={() => payFixedExpense(exp.id)}
                    className="bg-amber-500/20 text-amber-400 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-amber-500/30 transition-all"
                  >
                    Pay
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Transaction */}
          <div className="glass p-6 rounded-3xl space-y-4">
            <div className="flex bg-white/5 p-1 rounded-2xl">
              <button 
                onClick={() => setType('expense')}
                className={cn(
                  "flex-1 py-2 rounded-xl font-bold transition-all",
                  type === 'expense' ? "bg-red-500 text-white" : "text-zinc-500"
                )}
              >
                Expense
              </button>
              <button 
                onClick={() => setType('income')}
                className={cn(
                  "flex-1 py-2 rounded-xl font-bold transition-all",
                  type === 'income' ? "bg-emerald-500 text-white" : "text-zinc-500"
                )}
              >
                Income
              </button>
            </div>

            <h3 className="font-bold flex items-center gap-2">
              {type === 'expense' ? (
                <Plus className="w-5 h-5 text-red-400 rotate-45" />
              ) : (
                <Plus className="w-5 h-5 text-emerald-400" />
              )}
              Quick {type === 'expense' ? 'Expense' : 'Income'}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <input 
                placeholder="Amount"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={cn(
                  "bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2",
                  type === 'expense' ? "focus:ring-red-500" : "focus:ring-emerald-500"
                )}
              />
              <select 
                value={cat}
                onChange={(e) => setCat(e.target.value)}
                className={cn(
                  "bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2",
                  type === 'expense' ? "focus:ring-red-500" : "focus:ring-emerald-500"
                )}
              >
                {CATEGORIES.map(c => <option key={c} value={c} className="bg-zinc-900">{c}</option>)}
              </select>
              <input 
                placeholder="Description"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className={cn(
                  "col-span-2 bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2",
                  type === 'expense' ? "focus:ring-red-500" : "focus:ring-emerald-500"
                )}
              />
              <button 
                onClick={handleAddTransaction}
                className={cn(
                  "col-span-2 p-3 rounded-xl font-bold transition-all",
                  type === 'expense' ? "bg-red-600 hover:bg-red-500" : "bg-emerald-600 hover:bg-emerald-500"
                )}
              >
                Add {type === 'expense' ? 'Expense' : 'Income'}
              </button>
            </div>
          </div>

          <div className="glass p-6 rounded-3xl space-y-4">
            <h3 className="font-bold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              Spending Trend
            </h3>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                  <XAxis dataKey="name" stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis hide />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', border: 'none', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Bar dataKey="spent" fill="#f87171" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="earned" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-lg">Recent Transactions</h3>
            {state.transactions.slice().reverse().slice(0, 10).map(t => (
              <div key={t.id} className="glass p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="font-bold">{t.description || t.category}</p>
                  <p className="text-xs text-zinc-500">{t.date}</p>
                </div>
                <p className={cn(
                  "text-lg font-bold",
                  t.type === 'income' ? "text-emerald-400" : "text-red-400"
                )}>
                  {t.type === 'income' ? '+' : '-'}${t.amount.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </>
      ) : walletSubTab === 'history' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="glass p-4 rounded-2xl space-y-1">
              <p className="text-[10px] text-zinc-500 uppercase font-bold">Months Reached</p>
              <p className="text-2xl font-bold text-emerald-400">
                {savingsHistory.filter(h => h.reached).length} / {savingsHistory.length}
              </p>
            </div>
            <div className="glass p-4 rounded-2xl space-y-1">
              <p className="text-[10px] text-zinc-500 uppercase font-bold">Avg. Savings</p>
              <p className="text-2xl font-bold text-indigo-400">
                ${savingsHistory.length > 0 
                  ? (savingsHistory.reduce((acc, h) => acc + h.savings, 0) / savingsHistory.length).toFixed(0) 
                  : '0'}
              </p>
            </div>
          </div>

          <div className="glass p-6 rounded-3xl space-y-4">
            <h3 className="font-bold flex items-center gap-2">
              <History className="w-5 h-5 text-emerald-400" />
              Budget History
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetHistory.slice().reverse()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                  <XAxis 
                    dataKey="month" 
                    stroke="#666" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(val) => format(parseISO(val + "-01"), 'MMM yy')}
                  />
                  <YAxis stroke="#666" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', border: 'none', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff' }}
                    labelFormatter={(val) => format(parseISO(val + "-01"), 'MMMM yyyy')}
                  />
                  <ReferenceLine y={state.monthlyBudget} stroke="#10b981" strokeDasharray="3 3" label={{ position: 'top', value: 'Budget', fill: '#10b981', fontSize: 10 }} />
                  <Bar dataKey="spent" radius={[4, 4, 0, 0]}>
                    {budgetHistory.slice().reverse().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.spent <= entry.budget ? '#10b981' : '#ef4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass p-6 rounded-3xl space-y-4">
            <h3 className="font-bold flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-400" />
              Savings History
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={savingsHistory.slice().reverse()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                  <XAxis 
                    dataKey="month" 
                    stroke="#666" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(val) => format(parseISO(val + "-01"), 'MMM yy')}
                  />
                  <YAxis stroke="#666" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', border: 'none', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff' }}
                    labelFormatter={(val) => format(parseISO(val + "-01"), 'MMMM yyyy')}
                  />
                  <ReferenceLine y={state.savingsTarget} stroke="#6366f1" strokeDasharray="3 3" label={{ position: 'top', value: 'Target', fill: '#6366f1', fontSize: 10 }} />
                  <Bar dataKey="savings" radius={[4, 4, 0, 0]}>
                    {savingsHistory.slice().reverse().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.savings >= entry.target ? '#10b981' : '#f59e0b'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-lg">Monthly Performance</h3>
            {savingsHistory.map(item => (
              <div key={item.month} className="glass p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="font-bold">{format(parseISO(item.month + "-01"), 'MMMM yyyy')}</p>
                  <p className="text-xs text-zinc-500">Target: ${item.target}</p>
                </div>
                <div className="text-right">
                  <p className={cn(
                    "text-lg font-bold",
                    item.reached ? "text-emerald-400" : "text-amber-400"
                  )}>
                    ${item.savings.toFixed(2)}
                  </p>
                  <span className={cn(
                    "text-[10px] px-2 py-0.5 rounded-full font-bold uppercase",
                    item.reached ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"
                  )}>
                    {item.reached ? 'Target Reached' : 'Below Target'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="glass p-6 rounded-3xl space-y-8">
          <div className="space-y-4">
            <h3 className="font-bold text-lg border-b border-white/10 pb-2">Wallet Configuration</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-zinc-400 uppercase font-bold">Monthly Budget</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                  <input 
                    type="number"
                    value={state.monthlyBudget}
                    onChange={(e) => setState(prev => ({ ...prev, monthlyBudget: Number(e.target.value) }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 pl-8 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-zinc-400 uppercase font-bold">Savings Target</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                  <input 
                    type="number"
                    value={state.savingsTarget}
                    onChange={(e) => setState(prev => ({ ...prev, savingsTarget: Number(e.target.value) }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 pl-8 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
            <p className="text-[10px] text-zinc-500 italic">Your monthly budget is the amount you "top-up" every 1st of the month.</p>
          </div>

          <div className="space-y-4">
            <h3 className="font-bold text-lg border-b border-white/10 pb-2">Monthly Fixed Expenses</h3>
            
            <div className="bg-white/5 p-4 rounded-2xl space-y-3 border border-emerald-500/20">
              <p className="text-xs font-bold text-emerald-400 uppercase">Add New Fixed Expense</p>
              <div className="grid grid-cols-2 gap-2">
                <input 
                  placeholder="Name (e.g. Rent)"
                  value={newFixedName}
                  onChange={(e) => setNewFixedName(e.target.value)}
                  className="col-span-2 bg-white/5 border border-white/10 rounded-xl p-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input 
                  placeholder="Amount"
                  type="number"
                  value={newFixedAmount}
                  onChange={(e) => setNewFixedAmount(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-xl p-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input 
                  placeholder="Day (1-31)"
                  type="number"
                  value={newFixedDay}
                  onChange={(e) => setNewFixedDay(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-xl p-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button 
                  onClick={addFixedExpense}
                  className="col-span-2 bg-emerald-600 p-2 rounded-xl font-bold text-sm mt-2"
                >
                  Add Fixed Expense
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {state.fixedExpenses.map(exp => (
                <div key={exp.id} className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5">
                  <div className="flex flex-col">
                    <span className="font-medium">{exp.name}</span>
                    <span className="text-[10px] text-zinc-500 uppercase">Due: Day {exp.dayOfMonth}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-zinc-400">${exp.amount}</span>
                    <button 
                      onClick={() => deleteFixedExpense(exp.id)}
                      className="p-1 text-zinc-600 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingsView({ 
  state, 
  setState,
  onLogout
}: { 
  state: AppState; 
  setState: React.Dispatch<React.SetStateAction<AppState>>; 
  onLogout: () => void;
}) {
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newStartTime, setNewStartTime] = useState('08:00');
  const [newEndTime, setNewEndTime] = useState('20:00');

  const addTemplate = () => {
    if (!newTemplateName) return;
    const newTemplate: ShiftTemplate = {
      id: Math.random().toString(36).substr(2, 9),
      name: newTemplateName,
      startTime: newStartTime,
      endTime: newEndTime,
    };
    setState(prev => ({ ...prev, shiftTemplates: [...prev.shiftTemplates, newTemplate] }));
    setNewTemplateName('');
  };

  const deleteTemplate = (id: string) => {
    if (state.shiftTemplates.length <= 1) {
      alert("You need at least one template.");
      return;
    }
    setState(prev => ({ ...prev, shiftTemplates: prev.shiftTemplates.filter(t => t.id !== id) }));
  };

  return (
    <div className="space-y-6 pb-24 animate-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-3xl font-bold tracking-tight">Settings</h2>

      <div className="glass p-6 rounded-3xl space-y-6">
        {/* Account Section */}
        <div className="space-y-4">
          <h3 className="font-bold text-lg border-b border-white/10 pb-2 flex items-center gap-2">
            <UserIcon className="w-5 h-5 text-indigo-400" />
            Account
          </h3>
          <div className="flex items-center justify-between bg-white/5 p-4 rounded-2xl border border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600/20 rounded-full flex items-center justify-center text-indigo-400">
                <UserIcon className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold">{state.user?.username}</p>
                <p className="text-xs text-zinc-500">Active Session</p>
              </div>
            </div>
            <button 
              onClick={onLogout}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 rounded-xl text-sm font-bold hover:bg-red-500/20 transition-all"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-bold text-lg border-b border-white/10 pb-2 flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-400" />
            Shift Templates
          </h3>
          
          <div className="bg-white/5 p-4 rounded-2xl space-y-3 border border-indigo-500/20">
            <p className="text-xs font-bold text-indigo-400 uppercase">Add New Template</p>
            <div className="grid grid-cols-2 gap-2">
              <input 
                placeholder="Template Name"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                className="col-span-2 bg-white/5 border border-white/10 rounded-xl p-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input 
                type="time"
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl p-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input 
                type="time"
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl p-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button 
                onClick={addTemplate}
                className="col-span-2 bg-indigo-600 p-2 rounded-xl font-bold text-sm mt-2"
              >
                Add Template
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {state.shiftTemplates.map(template => (
              <div key={template.id} className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5">
                <div className="flex flex-col">
                  <span className="font-medium">{template.name}</span>
                  <span className="text-xs text-zinc-500">{template.startTime} - {template.endTime}</span>
                </div>
                <button 
                  onClick={() => deleteTemplate(template.id)}
                  className="p-1 text-zinc-600 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-white/5">
          <h3 className="font-bold text-lg flex items-center gap-2 text-zinc-400">
            <AlertCircle className="w-5 h-5" />
            About Life OS
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Your personal dashboard for managing life, work, and finances. 
            All data is stored locally on your device.
          </p>
          <div className="pt-2">
            <p className="text-[10px] text-zinc-600 uppercase font-bold">Version 2.1.0</p>
          </div>
        </div>

        <div className="space-y-4 pt-6 border-t border-red-500/20">
          <h3 className="font-bold text-lg flex items-center gap-2 text-red-400">
            <Trash2 className="w-5 h-5" />
            Danger Zone
          </h3>
          <p className="text-xs text-zinc-500">
            Once you delete your data, there is no going back. Please be certain.
          </p>
          <button 
            onClick={() => {
              if (confirm('Clear all data and account? This cannot be undone.')) {
                localStorage.removeItem(STORAGE_KEY);
                window.location.reload();
              }
            }}
            className="w-full p-4 bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl font-bold hover:bg-red-500/20 transition-all flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Delete All Data & Account
          </button>
        </div>
      </div>
    </div>
  );
}

function TasksView({ 
  state, 
  addTask, 
  updateTask,
  deleteTask,
  toggleTask 
}: { 
  state: AppState; 
  addTask: (title: string, type: Task['type'], canDoAtWork: boolean, duration: number, dayOfWeek?: number, frequency?: number, date?: string) => void; 
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void; 
}) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskType, setNewTaskType] = useState<Task['type']>('flexible');
  const [canDoAtWork, setCanDoAtWork] = useState(false);
  const [duration, setDuration] = useState('30');
  const [dayOfWeek, setDayOfWeek] = useState('1');
  const [frequency, setFrequency] = useState('3');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleAddTask = () => {
    if (!newTaskTitle) return;
    if (editingId) {
      updateTask(editingId, {
        title: newTaskTitle,
        type: newTaskType,
        canDoAtWork,
        durationMinutes: Number(duration),
        dayOfWeek: newTaskType === 'recurring' ? Number(dayOfWeek) : undefined,
        frequencyPerWeek: newTaskType === 'flexible' ? Number(frequency) : undefined,
        date: newTaskType === 'fixed' ? date : undefined
      });
      setEditingId(null);
    } else {
      addTask(
        newTaskTitle, 
        newTaskType, 
        canDoAtWork, 
        Number(duration), 
        newTaskType === 'recurring' ? Number(dayOfWeek) : undefined,
        newTaskType === 'flexible' ? Number(frequency) : undefined,
        newTaskType === 'fixed' ? date : undefined
      );
    }
    setNewTaskTitle('');
    setNewTaskType('flexible');
    setCanDoAtWork(false);
    setDuration('30');
  };

  const startEdit = (task: Task) => {
    setEditingId(task.id);
    setNewTaskTitle(task.title);
    setNewTaskType(task.type);
    setCanDoAtWork(task.canDoAtWork);
    setDuration(task.durationMinutes.toString());
    if (task.dayOfWeek !== undefined) setDayOfWeek(task.dayOfWeek.toString());
    if (task.frequencyPerWeek !== undefined) setFrequency(task.frequencyPerWeek.toString());
    if (task.date) setDate(task.date);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const isCompleted = (task: Task) => {
    if (task.type === 'fixed') return task.completed;
    return (task.completedDates || []).includes(todayStr);
  };

  const calculateDiscipline = (task: Task) => {
    const created = parseISO(task.createdAt);
    const now = new Date();
    const daysSince = differenceInDays(now, created) + 1;
    const completions = (task.completedDates || []).length + (task.type === 'fixed' && task.completed ? 1 : 0);

    if (task.type === 'fixed') {
      return task.completed ? 100 : 0;
    }

    if (task.type === 'recurring') {
      let expectedOccurrences = 0;
      for (let i = 0; i < daysSince; i++) {
        const d = addDays(created, i);
        if (d.getDay() === task.dayOfWeek) expectedOccurrences++;
      }
      if (expectedOccurrences === 0) return 100;
      return Math.min(100, (completions / expectedOccurrences) * 100);
    }

    if (task.type === 'flexible') {
      const weeksSince = Math.max(1, daysSince / 7);
      const expectedOccurrences = weeksSince * (task.frequencyPerWeek || 1);
      return Math.min(100, (completions / expectedOccurrences) * 100);
    }

    return 0;
  };

  const overallDiscipline = useMemo(() => {
    if (state.tasks.length === 0) return 0;
    const total = state.tasks.reduce((acc, t) => acc + calculateDiscipline(t), 0);
    return total / state.tasks.length;
  }, [state.tasks]);

  return (
    <div className="space-y-6 pb-24 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Tasks</h2>
        <div className="text-right">
          <p className="text-[10px] text-zinc-500 uppercase font-bold">Overall Discipline</p>
          <p className="text-xl font-bold text-indigo-400">{overallDiscipline.toFixed(0)}%</p>
        </div>
      </div>

      <div className="glass p-6 rounded-3xl space-y-4 border border-indigo-500/20">
        <h3 className="font-bold flex items-center justify-between">
          <span>{editingId ? 'Edit Task' : 'Add New Task'}</span>
          {editingId && (
            <button 
              onClick={() => {
                setEditingId(null);
                setNewTaskTitle('');
              }}
              className="text-xs text-zinc-500 hover:text-white"
            >
              Cancel
            </button>
          )}
        </h3>
        <div className="space-y-3">
          <input 
            placeholder="What needs to be done?"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-500 uppercase font-bold ml-1">Type</label>
              <select 
                value={newTaskType}
                onChange={(e) => setNewTaskType(e.target.value as Task['type'])}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              >
                <option value="flexible" className="bg-zinc-900">Flexible</option>
                <option value="recurring" className="bg-zinc-900">Recurring</option>
                <option value="fixed" className="bg-zinc-900">Fixed Date</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-500 uppercase font-bold ml-1">Duration (min)</label>
              <input 
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>
          </div>

          {newTaskType === 'recurring' && (
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-500 uppercase font-bold ml-1">Day of Week</label>
              <select 
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              >
                {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day, i) => (
                  <option key={day} value={i} className="bg-zinc-900">{day}</option>
                ))}
              </select>
            </div>
          )}

          {newTaskType === 'flexible' && (
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-500 uppercase font-bold ml-1">Days per Week</label>
              <input 
                type="number"
                min="1"
                max="7"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>
          )}

          {newTaskType === 'fixed' && (
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-500 uppercase font-bold ml-1">Date</label>
              <input 
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>
          )}

          <button 
            onClick={() => setCanDoAtWork(!canDoAtWork)}
            className={cn(
              "w-full p-3 rounded-xl font-bold transition-all border flex items-center justify-between",
              canDoAtWork ? "bg-indigo-600 border-indigo-500" : "bg-white/5 border-white/10 text-zinc-500"
            )}
          >
            <span>Can do at work?</span>
            <span className="text-[10px] uppercase">{canDoAtWork ? 'Yes' : 'No'}</span>
          </button>
          <button 
            onClick={handleAddTask}
            className="w-full bg-indigo-600 hover:bg-indigo-500 p-3 rounded-xl font-bold transition-all"
          >
            {editingId ? 'Update Task' : 'Add Task'}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {['fixed', 'recurring', 'flexible'].map(type => {
          const tasks = state.tasks.filter(t => t.type === type);
          if (tasks.length === 0) return null;
          return (
            <div key={type} className="space-y-2">
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-2">{type} Tasks</h3>
              {tasks.map(task => {
                const discipline = calculateDiscipline(task);
                return (
                  <div 
                    key={task.id} 
                    className="glass p-4 rounded-2xl flex items-center justify-between group hover:bg-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-3 flex-1" onClick={() => toggleTask(task.id)}>
                      {isCompleted(task) ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ) : (
                        <Circle className="w-5 h-5 text-zinc-600" />
                      )}
                      <div className="flex flex-col">
                        <span className={cn(
                          "font-medium",
                          isCompleted(task) && "line-through text-zinc-500"
                        )}>
                          {task.title}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-zinc-500 font-bold uppercase">
                            {task.durationMinutes}m {task.type === 'flexible' ? `• ${task.frequencyPerWeek}x/wk` : ''}
                          </span>
                          <span className={cn(
                            "text-[10px] font-bold px-1.5 py-0.5 rounded",
                            discipline >= 80 ? "bg-emerald-500/20 text-emerald-400" :
                            discipline >= 50 ? "bg-amber-500/20 text-amber-400" : "bg-red-500/20 text-red-400"
                          )}>
                            {discipline.toFixed(0)}% Discipline
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {task.canDoAtWork && (
                        <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-1 rounded-full uppercase font-bold tracking-tighter hidden sm:inline">Work Friendly</span>
                      )}
                      <button 
                        onClick={(e) => { e.stopPropagation(); startEdit(task); }}
                        className="p-2 text-zinc-500 hover:text-white hover:bg-white/5 rounded-lg transition-all"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); deleteTask(task.id); }}
                        className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- Main App Component ---
export default function App() {
  const [state, setState] = useState<AppState>(loadState());
  const [activeTab, setActiveTab] = useState<'home' | 'tasks' | 'schedule' | 'wallet' | 'settings' | 'insights'>('home');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [walletSubTab, setWalletSubTab] = useState<'dashboard' | 'history' | 'settings'>('dashboard');

  const handleLogout = () => {
    setIsAuthenticated(false);
    setActiveTab('home');
  };

  useEffect(() => {
    if (state.user) {
      // If user exists in state, we might want to auto-login for this session
      // For a real app, we'd check a session token
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // --- Logic Helpers ---

  const calculateSleep = (shift: Shift): SleepBlock => {
    const shiftStart = parseISO(`${shift.date}T${shift.startTime}`);
    const wakeUp = subHours(shiftStart, 1.5);
    const bedtime = subHours(wakeUp, 8);
    
    return {
      id: `sleep-${shift.id}`,
      date: shift.date,
      wakeUp: format(wakeUp, 'HH:mm'),
      bedtime: format(bedtime, 'HH:mm'),
    };
  };

  const sleepBlocks = useMemo(() => {
    return state.shifts.map(calculateSleep);
  }, [state.shifts]);

  const { monthlyIncome, monthlySavings, monthlyCredit, dailyCredit, accumulativeBudget } = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const daysLeft = differenceInDays(monthEnd, now) + 1;
    
    // Monthly Income (current month only)
    const monthlyIncome = state.transactions
      .filter(t => {
        const d = parseISO(t.date);
        return d >= monthStart && d <= monthEnd && t.type === 'income';
      })
      .reduce((acc, t) => acc + t.amount, 0);

    // Fixed Expenses (current month only)
    const currentMonthFixedExpense = state.transactions
      .filter(t => {
        const d = parseISO(t.date);
        const isThisMonth = d >= monthStart && d <= monthEnd;
        const isFixed = t.category === 'Bills' || t.description.startsWith('Fixed Expense:');
        return isThisMonth && t.type === 'expense' && isFixed;
      })
      .reduce((acc, t) => acc + t.amount, 0);

    // Variable Expenses (Total Expenses - Fixed Expenses)
    const totalMonthExpense = state.transactions
      .filter(t => {
        const d = parseISO(t.date);
        return d >= monthStart && d <= monthEnd && t.type === 'expense';
      })
      .reduce((acc, t) => acc + t.amount, 0);
    
    const variableExpense = totalMonthExpense - currentMonthFixedExpense;

    // Monthly Savings (Income - Fixed Expenses - Monthly Budget Allocation)
    const monthlySavings = monthlyIncome - currentMonthFixedExpense - state.monthlyBudget;

    // Monthly Credit (Budget - Variable Expenses)
    const monthlyCredit = state.monthlyBudget - variableExpense;

    // Daily Credit (Remaining Monthly Credit / Days Left)
    const dailyCredit = Math.max(0, monthlyCredit / daysLeft);

    // Accumulative Budget Calculation
    // Find all unique months that have transactions
    const transactionMonths = new Set(state.transactions.map(t => t.date.substring(0, 7)));
    // Add current month if not present
    transactionMonths.add(format(now, 'yyyy-MM'));
    
    const totalBudgetAllocated = transactionMonths.size * state.monthlyBudget;
    const totalVariableExpensesAllTime = state.transactions
      .filter(t => t.type === 'expense' && t.category !== 'Bills' && !t.description.startsWith('Fixed Expense:'))
      .reduce((acc, t) => acc + t.amount, 0);
    
    const accumulativeBudget = totalBudgetAllocated - totalVariableExpensesAllTime;

    return { monthlyIncome, monthlySavings, monthlyCredit, dailyCredit, accumulativeBudget };
  }, [state.monthlyBudget, state.transactions]);

  const currentShift = useMemo(() => {
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    return state.shifts.find(s => {
      if (s.date !== todayStr) return false;
      const start = parseISO(`${s.date}T${s.startTime}`);
      let end = parseISO(`${s.date}T${s.endTime}`);
      if (isBefore(end, start)) {
        end = addDays(end, 1);
      }
      return isWithinInterval(now, { start, end });
    });
  }, [state.shifts]);

  const budgetHistory = useMemo(() => {
    const months: Record<string, { budget: number, spent: number }> = {};
    
    state.transactions.forEach(t => {
      const month = t.date.substring(0, 7); // YYYY-MM
      if (!months[month]) months[month] = { budget: state.monthlyBudget, spent: 0 };
      if (t.type === 'expense' && t.category !== 'Bills' && !t.description.startsWith('Fixed Expense:')) {
        months[month].spent += t.amount;
      }
    });

    // Ensure current month is included
    const currentMonth = format(new Date(), 'yyyy-MM');
    if (!months[currentMonth]) months[currentMonth] = { budget: state.monthlyBudget, spent: 0 };

    return Object.entries(months)
      .sort((a, b) => b[0].localeCompare(a[0])) // Newest first
      .map(([month, data]) => ({
        month,
        spent: data.spent,
        budget: data.budget,
        remaining: data.budget - data.spent,
        respected: data.spent <= data.budget
      }));
  }, [state.transactions, state.monthlyBudget]);

  const dailySchedule = useMemo(() => {
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    const dayOfWeek = now.getDay();
    
    const todayShift = state.shifts.find(s => s.date === todayStr);
    const sleep = todayShift ? calculateSleep(todayShift) : null;
    
    // Get tasks for today
    const tasksForToday = state.tasks.filter(t => {
      if (t.type === 'fixed' && t.date === todayStr) return true;
      if (t.type === 'recurring' && t.dayOfWeek === dayOfWeek) return true;
      if (t.type === 'flexible' && t.frequencyPerWeek) {
        const startOfWk = startOfWeek(now);
        const endOfWk = addDays(startOfWk, 6);
        const completedThisWeek = (t.completedDates || []).filter(d => {
          const date = parseISO(d);
          return date >= startOfWk && date <= endOfWk;
        }).length;
        return !(t.completedDates || []).includes(todayStr) && completedThisWeek < t.frequencyPerWeek;
      }
      return false;
    });

    const isCompleted = (task: Task) => {
      if (task.type === 'fixed') return task.completed;
      return (task.completedDates || []).includes(todayStr);
    };

    const pendingTasks = tasksForToday.filter(t => !isCompleted(t));
    
    // Basic scheduling logic
    const plan: { time: string, label: string, type: 'work' | 'sleep' | 'task', duration?: number, taskId?: string }[] = [];
    
    if (sleep) {
      plan.push({ time: sleep.bedtime, label: 'Sleep (Bedtime)', type: 'sleep' });
      plan.push({ time: sleep.wakeUp, label: 'Wake Up', type: 'sleep' });
    }
    
    if (todayShift) {
      plan.push({ time: todayShift.startTime, label: 'Work Shift Starts', type: 'work' });
      plan.push({ time: todayShift.endTime, label: 'Work Shift Ends', type: 'work' });
    }

    // Sort plan by time
    plan.sort((a, b) => a.time.localeCompare(b.time));

    return { plan, pendingTasks };
  }, [state.tasks, state.shifts]);

  const scheduleWarning = useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 is Sunday
    const hour = now.getHours();
    
    if (dayOfWeek === 0 && hour >= 20) {
      const nextWeekStart = addDays(startOfWeek(now), 7);
      const nextWeekEnd = addDays(nextWeekStart, 7);
      const shiftsNextWeek = state.shifts.filter(s => {
        const d = parseISO(s.date);
        return d >= nextWeekStart && d < nextWeekEnd;
      });
      return shiftsNextWeek.length === 0;
    }
    return false;
  }, [state.shifts]);

  // --- Actions ---

  const addShift = (date: string, startTime: string, endTime: string, templateId?: string) => {
    const newShift: Shift = {
      id: Math.random().toString(36).substr(2, 9),
      date,
      startTime,
      endTime,
      templateId,
    };
    setState(prev => ({ ...prev, shifts: [...prev.shifts, newShift] }));
  };

  const deleteShift = (id: string) => {
    setState(prev => ({ ...prev, shifts: prev.shifts.filter(s => s.id !== id) }));
  };

  const addTask = (
    title: string, 
    type: Task['type'], 
    canDoAtWork: boolean, 
    durationMinutes: number,
    dayOfWeek?: number,
    frequencyPerWeek?: number,
    date?: string
  ) => {
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      type,
      canDoAtWork,
      durationMinutes,
      dayOfWeek,
      frequencyPerWeek,
      date,
      completed: false,
      completedDates: [],
      createdAt: new Date().toISOString(),
    };
    setState(prev => ({ ...prev, tasks: [...prev.tasks, newTask] }));
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    setState(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => t.id === id ? { ...t, ...updates } : t)
    }));
  };

  const deleteTask = (id: string) => {
    setState(prev => ({
      ...prev,
      tasks: prev.tasks.filter(t => t.id !== id)
    }));
  };

  const toggleTask = (id: string) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    setState(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => {
        if (t.id !== id) return t;
        if (t.type === 'fixed') {
          return { ...t, completed: !t.completed };
        } else {
          const isCompletedToday = (t.completedDates || []).includes(today);
          return {
            ...t,
            completedDates: isCompletedToday 
              ? (t.completedDates || []).filter(d => d !== today)
              : [...(t.completedDates || []), today]
          };
        }
      })
    }));
  };

  const addTransaction = (amount: number, description: string, category: string, type: 'income' | 'expense') => {
    const newTransaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      amount,
      description,
      category,
      type,
      date: format(new Date(), 'yyyy-MM-dd'),
    };
    setState(prev => ({ 
      ...prev, 
      transactions: [...prev.transactions, newTransaction]
    }));
  };

  const payFixedExpense = (expenseId: string) => {
    const expense = state.fixedExpenses.find(e => e.id === expenseId);
    if (!expense) return;

    const currentMonth = format(new Date(), 'yyyy-MM');
    if (expense.paidMonths.includes(currentMonth)) return;

    addTransaction(expense.amount, `Fixed Expense: ${expense.name}`, expense.category, 'expense');
    
    setState(prev => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.map(e => 
        e.id === expenseId 
          ? { ...e, paidMonths: [...e.paidMonths, currentMonth] } 
          : e
      )
    }));
  };

  if (!isAuthenticated || !state.user) {
    return <AuthView state={state} setState={setState} onLogin={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="max-w-lg mx-auto min-h-screen relative px-4 pt-8">
      {/* Background Glows */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-600/10 blur-[120px] rounded-full" />
      </div>

      {/* Content */}
      <main>
        {activeTab === 'home' && (
          <HomeView 
            state={state} 
            monthlyIncome={monthlyIncome}
            monthlySavings={monthlySavings}
            monthlyCredit={monthlyCredit}
            dailyCredit={dailyCredit} 
            accumulativeBudget={accumulativeBudget}
            dailySchedule={dailySchedule}
            currentShift={currentShift} 
            scheduleWarning={scheduleWarning} 
            toggleTask={toggleTask} 
            setActiveTab={setActiveTab}
          />
        )}
        {activeTab === 'tasks' && (
          <TasksView 
            state={state} 
            addTask={addTask} 
            updateTask={updateTask}
            deleteTask={deleteTask}
            toggleTask={toggleTask} 
          />
        )}
        {activeTab === 'schedule' && (
          <ScheduleView 
            state={state} 
            addShift={addShift} 
            deleteShift={deleteShift} 
            calculateSleep={calculateSleep}
          />
        )}
        {activeTab === 'wallet' && (
          <WalletView 
            state={state} 
            monthlyIncome={monthlyIncome}
            monthlySavings={monthlySavings}
            monthlyCredit={monthlyCredit}
            dailyCredit={dailyCredit} 
            accumulativeBudget={accumulativeBudget}
            budgetHistory={budgetHistory}
            addTransaction={addTransaction} 
            payFixedExpense={payFixedExpense}
            walletSubTab={walletSubTab}
            setWalletSubTab={setWalletSubTab}
            setState={setState}
          />
        )}
        {activeTab === 'insights' && (
          <TaskInsightsView state={state} />
        )}
        {activeTab === 'settings' && (
          <SettingsView 
            state={state} 
            setState={setState} 
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-6 left-4 right-4 glass-dark rounded-[32px] p-2 flex items-center justify-around shadow-2xl z-50">
        <button 
          onClick={() => setActiveTab('home')}
          className={cn(
            "p-4 rounded-full transition-all duration-300",
            activeTab === 'home' ? "bg-indigo-600 text-white scale-110" : "text-zinc-500 hover:text-zinc-300"
          )}
        >
          <Home className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveTab('tasks')}
          className={cn(
            "p-4 rounded-full transition-all duration-300",
            activeTab === 'tasks' ? "bg-indigo-600 text-white scale-110" : "text-zinc-500 hover:text-zinc-300"
          )}
        >
          <CheckCircle2 className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveTab('schedule')}
          className={cn(
            "p-4 rounded-full transition-all duration-300",
            activeTab === 'schedule' ? "bg-indigo-600 text-white scale-110" : "text-zinc-500 hover:text-zinc-300"
          )}
        >
          <Calendar className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveTab('wallet')}
          className={cn(
            "p-4 rounded-full transition-all duration-300",
            activeTab === 'wallet' ? "bg-indigo-600 text-white scale-110" : "text-zinc-500 hover:text-zinc-300"
          )}
        >
          <Wallet className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveTab('insights')}
          className={cn(
            "p-4 rounded-full transition-all duration-300",
            activeTab === 'insights' ? "bg-indigo-600 text-white scale-110" : "text-zinc-500 hover:text-zinc-300"
          )}
        >
          <Activity className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveTab('settings')}
          className={cn(
            "p-4 rounded-full transition-all duration-300",
            activeTab === 'settings' ? "bg-indigo-600 text-white scale-110" : "text-zinc-500 hover:text-zinc-300"
          )}
        >
          <SettingsIcon className="w-6 h-6" />
        </button>
      </nav>
    </div>
  );
}
