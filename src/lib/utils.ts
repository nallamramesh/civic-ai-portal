import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isValid } from 'date-fns';
import type { DateValue } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toDate(value: DateValue): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isValid(value) ? value : null;
  if (typeof value === 'string') {
    const d = new Date(value);
    return isValid(d) ? d : null;
  }
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    const d = value.toDate();
    return isValid(d) ? d : null;
  }
  if (typeof value === 'object' && 'seconds' in value && typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  return null;
}

export function formatDateTime(value: DateValue, pattern = 'dd MMM yyyy, hh:mm a'): string {
  const d = toDate(value);
  return d ? format(d, pattern) : '—';
}

export function formatDateOnly(value: DateValue, pattern = 'dd MMM yyyy'): string {
  const d = toDate(value);
  return d ? format(d, pattern) : '—';
}

export function formatRelativeTime(value: DateValue): string {
  const d = toDate(value);
  return d ? formatDistanceToNow(d, { addSuffix: true }) : '—';
}

export function isDeadlinePast(value: DateValue): boolean {
  const d = toDate(value);
  if (!d) return false;
  return d.getTime() < Date.now();
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];
export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateUploadFile(
  file: File,
  kind: 'photo' | 'document',
  maxSizeMb = 5
): string | null {
  const allowed = kind === 'photo' ? ALLOWED_IMAGE_TYPES : ALLOWED_DOCUMENT_TYPES;
  if (!allowed.includes(file.type)) {
    return kind === 'photo'
      ? `Unsupported image format for "${file.name}". Use JPG, PNG, or WebP.`
      : `Unsupported document format for "${file.name}". Use PDF, JPG, PNG, or WebP.`;
  }
  const limit = maxSizeMb * 1024 * 1024;
  if (file.size > limit) {
    return `"${file.name}" exceeds the ${maxSizeMb} MB file size limit.`;
  }
  return null;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
}

export function exportToCsv(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>) {
  const escapeCell = (val: string | number | null | undefined): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function getRoleLabel(role?: string): string {
  switch (role) {
    case 'citizen':
      return 'Citizen';
    case 'employee':
      return 'Government Employee';
    case 'admin':
      return 'Administrator';
    case 'super_admin':
      return 'Super Administrator';
    case 'system':
      return 'Automated System';
    default:
      return 'User';
  }
}

export function getDashboardPathForRole(role?: string): string {
  switch (role) {
    case 'citizen':
      return '/citizen';
    case 'employee':
      return '/employee';
    case 'admin':
      return '/admin';
    case 'super_admin':
      return '/super-admin';
    default:
      return '/';
  }
}

export function extractErrorMessage(err: unknown): string {
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object') {
    const e = err as { code?: string; message?: string };
    switch (e.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password. Please verify your credentials.';
      case 'auth/email-already-in-use':
        return 'An account with this email address already exists.';
      case 'auth/weak-password':
        return 'Password is too weak. Use at least 8 characters with letters and numbers.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please wait a moment and try again.';
      case 'permission-denied':
      case 'functions/permission-denied':
        return 'You do not have permission to perform this action.';
      case 'functions/unauthenticated':
        return 'Please sign in to continue.';
      case 'functions/not-found':
        return e.message || 'The requested record could not be found.';
      default:
        return e.message || 'An unexpected error occurred. Please try again.';
    }
  }
  return 'An unexpected error occurred. Please try again.';
}
