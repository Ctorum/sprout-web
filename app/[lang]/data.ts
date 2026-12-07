export const scopes = ["personal", "household", "company"] as const;
export type Scope = (typeof scopes)[number];

export type User = { id: string; email: string; name: string };
export type Auth = { token: string; user: User };

export type Progress = {
  saved: number;
  share: number;
  plan: number[];
  aheadMonths: number;
  monthlyNeeded: number;
  monthsLeft: number;
  deadline: string;
  overdue: boolean;
  pace: number;
  arrival: string | null;
  skipArrival: string | null;
};

export type Goal = {
  id: string;
  name: string;
  target: number;
  months: number;
  start: string;
  history: number[];
  split?: Record<string, number>;
  progress: Progress;
};

export type Contribution = {
  month: string;
  amount: number;
};

export type Entry = {
  id: string;
  name: string;
  amount: number;
  kind: "debt" | "credit" | "invest";
  dueDate: string;
  inDays: number;
  confirmed: boolean;
  settled: boolean;
};

export type Holding = { id: string; name: string; value: number; change: number };

export type Account = {
  id: string;
  name: string;
  kind: "checking" | "savings" | "cash" | "card";
  balance: number;
};

export type Member = {
  id: string;
  name: string;
  income: number;
  expenses: number;
  surplus: number;
  put: number;
};

export type NetWorthPoint = { date: string; value: number };

export type CashCycle = {
  receivableDays: number;
  payableDays: number;
  gapDays: number;
  cashNeeded: number;
};

export type ScopeData = {
  netWorth: number;
  netWorthHistory: NetWorthPoint[];
  income: number;
  expenses: number;
  goals: Goal[];
  upcoming: Entry[];
  holdings: Holding[];
  accounts: Account[];
  members?: Member[];
  cashCycle?: CashCycle;
};

export type Plan = {
  surplus: number;
  needed: number;
  gap: number;
  goals: {
    id: string;
    name: string;
    needed: number;
    funded: number;
    monthsSlip: number | null;
  }[];
};

export type FlowWindow = {
  from: string;
  to: string;
  confirmedIn: number;
  expectedIn: number;
  out: number;
};
