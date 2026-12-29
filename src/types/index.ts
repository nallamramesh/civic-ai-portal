export type UserRole =
  | 'citizen'
  | 'employee'
  | 'admin'
  | 'super_admin';

export type AccountStatus = 'active' | 'inactive' | 'suspended';

export type ComplaintStatus =
  | 'Submitted'
  | 'Assigned'
  | 'Received'
  | 'Under Review'
  | 'In Progress'
  | 'Action Taken'
  | 'Resolved'
  | 'Rejected'
  | 'Escalated'
  | 'Reopened'
  | 'Closed';

export interface TimestampLike {
  toDate: () => Date;
  seconds: number;
  nanoseconds: number;
}

export type DateValue = TimestampLike | Date | string | null | undefined;

export interface UserProfile {
  uid: string;
  role: UserRole;
  fullName: string;
  email: string;
  mobileNumber: string;
  accountStatus: AccountStatus;
  // Citizen & Officer shared location references
  stateId?: string;
  districtId: string;
  districtName?: string;
  mandalId: string;
  mandalName?: string;
  villageId: string;
  villageName?: string;
  wardId: string;
  wardName?: string;
  address?: string;
  // Employee / Admin specific
  employeeId?: string;
  designationId?: string;
  designationName?: string;
  departmentId?: string;
  departmentName?: string;
  hierarchyLevel?: number;
  permissions?: string[];
  fcmTokens?: string[];
  createdAt?: DateValue;
  updatedAt?: DateValue;
  createdBy?: string;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  path: string;
  contentType: string;
  size: number;
  kind: 'photo' | 'document' | 'action_photo' | 'resolution_report';
  uploadedBy: string;
  uploadedAt: string;
}

export interface Complaint {
  id: string;
  complaintId: string; // e.g., GRV-2026-000001
  citizenId: string;
  citizenName: string;
  title: string;
  description: string;
  category: string; // categoryId
  categoryName?: string;
  departmentId?: string;
  departmentName?: string;
  districtId: string;
  districtName?: string;
  mandalId: string;
  mandalName?: string;
  villageId: string;
  villageName?: string;
  wardId: string;
  wardName?: string;
  address: string;
  landmark?: string;
  attachments: Attachment[];
  actionAttachments?: Attachment[];
  assignedOfficerId: string | null;
  assignedOfficerName?: string | null;
  currentAuthority: string;
  currentDesignationId?: string | null;
  currentEscalationLevel: number;
  escalationPolicyId?: string | null;
  status: ComplaintStatus;
  resolutionRemarks?: string;
  rejectionReason?: string;
  reopenReason?: string;
  reopenCount?: number;
  escalationCount?: number;
  createdAt: DateValue;
  updatedAt: DateValue;
  escalationDeadline: DateValue;
  resolvedAt?: DateValue;
  closedAt?: DateValue;
  lastEscalatedAt?: DateValue;
  isOverdue?: boolean;
}

export interface ComplaintHistoryEntry {
  id: string;
  complaintDocId: string;
  complaintId: string;
  previousStatus?: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  remarks: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  visibility: 'public' | 'internal';
  attachments?: Attachment[];
  metadata?: Record<string, unknown>;
  createdAt: DateValue;
}

export interface EscalationRecord {
  id: string;
  complaintDocId: string;
  complaintId: string;
  fromLevel: number;
  toLevel: number;
  fromOfficerId: string | null;
  fromOfficerName: string;
  fromAuthority: string;
  toOfficerId: string | null;
  toOfficerName: string;
  toAuthority: string;
  reason: string;
  policyId: string;
  previousDeadline: DateValue;
  newDeadline: DateValue;
  triggeredBy: 'scheduler' | 'admin' | 'officer';
  idempotencyKey: string;
  createdAt: DateValue;
}

export type NotificationType =
  | 'complaint_submitted'
  | 'complaint_assigned'
  | 'officer_acknowledged'
  | 'status_changed'
  | 'complaint_escalated'
  | 'complaint_resolved'
  | 'complaint_reopened'
  | 'complaint_rejected'
  | 'system_alert';

export interface AppNotification {
  id: string;
  notificationId: string;
  userId: string;
  complaintDocId?: string;
  complaintId?: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  createdAt: DateValue;
}

export interface District {
  id: string;
  name: string;
  code: string;
  stateName?: string;
  active: boolean;
  createdAt?: DateValue;
}

export interface Mandal {
  id: string;
  districtId: string;
  districtName?: string;
  name: string;
  code: string;
  active: boolean;
  createdAt?: DateValue;
}

export interface Village {
  id: string;
  districtId: string;
  mandalId: string;
  mandalName?: string;
  name: string;
  code: string;
  active: boolean;
  createdAt?: DateValue;
}

export interface Ward {
  id: string;
  districtId: string;
  mandalId: string;
  villageId: string;
  villageName?: string;
  name: string;
  number: string;
  active: boolean;
  createdAt?: DateValue;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string;
  active: boolean;
  createdAt?: DateValue;
}

export interface Designation {
  id: string;
  name: string;
  code: string;
  level: number; // 1 = Ward Member, 2 = MPTC/GPTC, 3 = MRO/VRO, 4 = Higher, 5 = District
  scope: 'ward' | 'village' | 'mandal' | 'district' | 'state';
  departmentId?: string;
  active: boolean;
  createdAt?: DateValue;
}

export interface ComplaintCategory {
  id: string;
  name: string;
  code: string;
  description: string;
  departmentId?: string;
  departmentName?: string;
  escalationPolicyId?: string;
  iconKey?: string;
  active: boolean;
  createdAt?: DateValue;
}

export interface EscalationStep {
  level: number;
  designationId: string;
  designationName: string;
  scope: 'ward' | 'village' | 'mandal' | 'district' | 'state';
  deadlineDays: number;
  notifyOnAssign?: boolean;
}

export interface EscalationPolicy {
  id: string;
  name: string;
  description?: string;
  categoryId?: string | null; // null = default fallback policy
  categoryName?: string;
  districtId?: string | null; // null = applies to all districts
  districtName?: string;
  steps: EscalationStep[];
  active: boolean;
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  summary: string;
  details?: Record<string, unknown>;
  createdAt: DateValue;
}

export interface RolePermissionConfig {
  role: UserRole;
  permissions: string[];
  updatedAt?: DateValue;
  updatedBy?: string;
}

export interface SystemSettings {
  id: string;
  portalName: string;
  organizationDisclaimer: string;
  supportEmail: string;
  supportPhone: string;
  defaultStateName: string;
  maxUploadSizeMb: number;
  maxAttachmentsPerComplaint: number;
  autoEscalationEnabled: boolean;
  escalationCheckIntervalMinutes: number;
  allowCitizenReopen: boolean;
  maxReopenCount: number;
  duplicateDetectionWindowHours: number;
  referencePrefix: string;
  updatedAt?: DateValue;
  updatedBy?: string;
}

export interface PublicPortalStats {
  totalComplaints: number;
  resolvedComplaints: number;
  pendingComplaints: number;
  underInvestigation: number;
  escalatedComplaints: number;
}

export interface TrackComplaintResult {
  complaintId: string;
  title: string;
  categoryName: string;
  districtName: string;
  mandalName: string;
  villageName: string;
  wardName: string;
  status: ComplaintStatus;
  currentAuthority: string;
  currentEscalationLevel: number;
  resolutionRemarks?: string;
  rejectionReason?: string;
  createdAt: string | null;
  updatedAt: string | null;
  escalationDeadline: string | null;
  resolvedAt: string | null;
  history: Array<{
    newStatus: ComplaintStatus;
    previousStatus?: ComplaintStatus | null;
    remarks: string;
    actorRole: string;
    actorName: string;
    createdAt: string | null;
  }>;
  escalations: Array<{
    fromLevel: number;
    toLevel: number;
    fromAuthority: string;
    toAuthority: string;
    reason: string;
    createdAt: string | null;
  }>;
}
