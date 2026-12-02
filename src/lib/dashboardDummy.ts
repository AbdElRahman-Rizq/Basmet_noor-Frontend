/**
 * Dummy data for the dashboard (الصفحة الرئيسية) — placeholder only.
 *
 * The backend has no dashboard/statistics endpoint yet, so the page renders
 * this static sample data, clearly badged as تجريبي in the UI. Replace it
 * with live API data when a stats endpoint exists; until then, nothing here
 * is a real count. No real names are used anywhere.
 */

export interface DashboardStats {
  totalChildren: number
  activeCases: number
  unassignedCases: number
  specialists: number
}

export const DASHBOARD_STATS: DashboardStats = {
  totalChildren: 48,
  activeCases: 32,
  unassignedCases: 7,
  specialists: 6,
}

export interface RecentChild {
  childCode: string
  age: number
  nationality: string
  neighborhood: string
  registeredAt: string
}

export const RECENT_CHILDREN: RecentChild[] = [
  { childCode: 'AHMO1', age: 7, nationality: 'مصرية', neighborhood: 'مدينة نصر', registeredAt: '2026-12-02' },
  { childCode: 'MONA2', age: 5, nationality: 'مصرية', neighborhood: 'المعادي', registeredAt: '2026-12-01' },
  { childCode: 'KARE3', age: 9, nationality: 'مصرية', neighborhood: 'الزهراء', registeredAt: '2026-11-30' },
  { childCode: 'SAMI4', age: 6, nationality: 'سورية', neighborhood: 'فيصل', registeredAt: '2026-11-29' },
  { childCode: 'NADA5', age: 8, nationality: 'مصرية', neighborhood: 'حلوان', registeredAt: '2026-11-28' },
]

export interface RecentCase {
  childCode: string
  branchName: string
  specialistName: string | null
  assignedAt: string | null
}

export const RECENT_CASES: RecentCase[] = [
  { childCode: 'AHMO1', branchName: 'Main Branch (Placeholder)', specialistName: 'أ. منى علي', assignedAt: '2026-12-01' },
  { childCode: 'MONA2', branchName: 'Second Branch (Placeholder)', specialistName: 'أ. أحمد حسن', assignedAt: '2026-11-30' },
  { childCode: 'KARE3', branchName: 'Main Branch (Placeholder)', specialistName: null, assignedAt: null },
  { childCode: 'SAMI4', branchName: 'Second Branch (Placeholder)', specialistName: 'أ. سارة محمود', assignedAt: '2026-11-28' },
]

export interface CasesByBranch {
  branchName: string
  count: number
}

export const CASES_BY_BRANCH: CasesByBranch[] = [
  { branchName: 'Main Branch (Placeholder)', count: 18 },
  { branchName: 'Second Branch (Placeholder)', count: 14 },
]

export interface WeeklyRegistrations {
  weekLabel: string
  count: number
}

export const WEEKLY_REGISTRATIONS: WeeklyRegistrations[] = [
  { weekLabel: 'الأسبوع 1', count: 4 },
  { weekLabel: 'الأسبوع 2', count: 7 },
  { weekLabel: 'الأسبوع 3', count: 5 },
  { weekLabel: 'الأسبوع 4', count: 9 },
]
