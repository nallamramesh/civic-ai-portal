import type { ComplaintStatus, UserRole } from '@/types';

export const APP_NAME = 'Civic AI';
export const APP_SUBTITLE = 'Public Grievance Redressal Management System';
export const INDEPENDENT_DISCLAIMER =
  'Civic AI is an independent public grievance management platform designed to improve citizen-authority communication and complaint transparency. It is not an officially operated government portal unless formally authorized.';

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'Assigned',
  'Received',
  'Under Review',
  'In Progress',
  'Action Taken',
  'Resolved',
  'Rejected',
  'Escalated',
  'Reopened',
  'Closed',
];

export const ACTIVE_OPEN_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'Assigned',
  'Received',
  'Under Review',
  'In Progress',
  'Action Taken',
  'Escalated',
  'Reopened',
];

export const INVESTIGATION_STATUSES: ComplaintStatus[] = [
  'Received',
  'Under Review',
  'In Progress',
  'Action Taken',
];

export const RESOLVED_STATUSES: ComplaintStatus[] = ['Resolved', 'Closed'];

export const STATUS_BADGE_STYLES: Record<ComplaintStatus, { bg: string; text: string; border: string; dot: string }> = {
  Submitted: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300', dot: 'bg-slate-500' },
  Assigned: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200', dot: 'bg-blue-600' },
  Received: { bg: 'bg-sky-50', text: 'text-sky-800', border: 'border-sky-200', dot: 'bg-sky-600' },
  'Under Review': { bg: 'bg-indigo-50', text: 'text-indigo-800', border: 'border-indigo-200', dot: 'bg-indigo-600' },
  'In Progress': { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200', dot: 'bg-amber-600' },
  'Action Taken': { bg: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200', dot: 'bg-teal-600' },
  Resolved: { bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200', dot: 'bg-emerald-600' },
  Rejected: { bg: 'bg-red-50', text: 'text-red-800', border: 'border-red-200', dot: 'bg-red-600' },
  Escalated: { bg: 'bg-orange-50', text: 'text-orange-800', border: 'border-orange-300', dot: 'bg-orange-600' },
  Reopened: { bg: 'bg-rose-50', text: 'text-rose-800', border: 'border-rose-200', dot: 'bg-rose-600' },
  Closed: { bg: 'bg-navy-50', text: 'text-navy-800', border: 'border-navy-200', dot: 'bg-navy-700' },
};

export const PROGRESS_TRACK_STEPS: Array<{ status: ComplaintStatus; label: string }> = [
  { status: 'Submitted', label: 'Submitted' },
  { status: 'Assigned', label: 'Assigned' },
  { status: 'Received', label: 'Received' },
  { status: 'Under Review', label: 'Under Review' },
  { status: 'In Progress', label: 'In Progress' },
  { status: 'Action Taken', label: 'Action Taken' },
  { status: 'Resolved', label: 'Resolved' },
];

export const PUBLIC_SERVICE_CATEGORIES = [
  {
    key: 'drinking_water',
    name: 'Drinking Water Supply',
    description: 'Pipeline leaks, irregular supply, contamination, borewell or tank repairs.',
    icon: 'Droplets',
  },
  {
    key: 'roads',
    name: 'Road Damage & Repairs',
    description: 'Potholes, damaged village or urban roads, culvert collapse, encroachment.',
    icon: 'Route',
  },
  {
    key: 'drainage',
    name: 'Drainage & Stormwater',
    description: 'Blocked drains, waterlogging, open manhole covers, sewage overflow.',
    icon: 'Waves',
  },
  {
    key: 'streetlights',
    name: 'Streetlights',
    description: 'Non-functional streetlights, damaged poles, dark intersections, timer faults.',
    icon: 'Lightbulb',
  },
  {
    key: 'garbage',
    name: 'Garbage Collection',
    description: 'Missed doorstep pickup, overflowing bins, illegal waste dumping spots.',
    icon: 'Trash2',
  },
  {
    key: 'sanitation',
    name: 'Sanitation & Hygiene',
    description: 'Public toilet maintenance, vector control, fogging, stagnant water.',
    icon: 'Sparkles',
  },
  {
    key: 'infrastructure',
    name: 'Public Infrastructure',
    description: 'Community halls, bus shelters, schools, anganwadi buildings, public parks.',
    icon: 'Building2',
  },
  {
    key: 'electricity',
    name: 'Public Electricity Issues',
    description: 'Transformer hazards, low voltage in public areas, sagging overhead lines.',
    icon: 'Zap',
  },
  {
    key: 'revenue',
    name: 'Revenue & Land Records',
    description: 'Mutation delays, survey requests, boundary disputes, certificate issues.',
    icon: 'FileText',
  },
  {
    key: 'village_dev',
    name: 'Village Development',
    description: 'Rural development works, public ponds, livelihood assets, community schemes.',
    icon: 'Landmark',
  },
  {
    key: 'other',
    name: 'Other Public Services',
    description: 'Any civic issue or public service deficiency not listed above.',
    icon: 'ClipboardList',
  },
];

export const DEFAULT_HIERARCHY_SUGGESTIONS = [
  { level: 1, title: 'Ward Member', scope: 'ward' as const, defaultDays: 3 },
  { level: 2, title: 'MPTC / GPTC Representative', scope: 'village' as const, defaultDays: 5 },
  { level: 3, title: 'MRO / VRO', scope: 'mandal' as const, defaultDays: 7 },
  { level: 4, title: 'Higher Government Authority', scope: 'district' as const, defaultDays: 10 },
  { level: 5, title: 'District-Level Authority', scope: 'district' as const, defaultDays: 14 },
];

export const ALL_PERMISSIONS = [
  { key: 'complaints.submit', label: 'Submit Complaints', group: 'Complaints' },
  { key: 'complaints.view_own', label: 'View Own Complaints', group: 'Complaints' },
  { key: 'complaints.reopen_own', label: 'Request Reopening', group: 'Complaints' },
  { key: 'complaints.view_assigned', label: 'View Assigned Jurisdiction Complaints', group: 'Complaints' },
  { key: 'complaints.update_status', label: 'Update Status & Remarks', group: 'Complaints' },
  { key: 'complaints.forward', label: 'Forward Complaints', group: 'Complaints' },
  { key: 'complaints.view_all', label: 'View All Complaints', group: 'Complaints' },
  { key: 'employees.manage', label: 'Create & Manage Employees', group: 'Administration' },
  { key: 'geography.manage', label: 'Manage Geography Hierarchy', group: 'Administration' },
  { key: 'categories.manage', label: 'Manage Departments & Categories', group: 'Administration' },
  { key: 'escalation.manage', label: 'Configure Escalation Policies', group: 'Administration' },
  { key: 'analytics.view', label: 'View Analytics & Export Reports', group: 'Analytics' },
  { key: 'admins.manage', label: 'Create & Manage Administrators', group: 'Super Admin' },
  { key: 'permissions.manage', label: 'Configure Role Permissions', group: 'Super Admin' },
  { key: 'audit.view', label: 'Inspect Audit Logs', group: 'Super Admin' },
  { key: 'settings.manage', label: 'Manage Global System Settings', group: 'Super Admin' },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  citizen: ['complaints.submit', 'complaints.view_own', 'complaints.reopen_own'],
  employee: [
    'complaints.view_assigned',
    'complaints.update_status',
    'complaints.forward',
  ],
  admin: [
    'complaints.view_all',
    'complaints.update_status',
    'complaints.forward',
    'employees.manage',
    'geography.manage',
    'categories.manage',
    'escalation.manage',
    'analytics.view',
  ],
  super_admin: ALL_PERMISSIONS.map((p) => p.key),
};
