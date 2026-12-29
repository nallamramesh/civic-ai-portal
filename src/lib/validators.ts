import { z } from 'zod';

const phoneRegex = /^[+]?[0-9\s\-]{10,15}$/;

export const citizenRegisterSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required (at least 2 characters)').max(100),
    mobileNumber: z.string().trim().regex(phoneRegex, 'Enter a valid 10–15 digit mobile number'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must include at least one letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    confirmPassword: z.string(),
    districtId: z.string().min(1, 'Please select a district'),
    mandalId: z.string().min(1, 'Please select a mandal'),
    villageId: z.string().min(1, 'Please select a village'),
    wardId: z.string().min(1, 'Please select a ward'),
    address: z.string().trim().min(8, 'Please enter your complete residential address').max(400),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  mobileNumber: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number'),
  districtId: z.string().min(1, 'Select a district'),
  mandalId: z.string().min(1, 'Select a mandal'),
  villageId: z.string().min(1, 'Select a village'),
  wardId: z.string().min(1, 'Select a ward'),
  address: z.string().trim().min(5, 'Address is required').max(400),
});

export const complaintSubmissionSchema = z.object({
  title: z.string().trim().min(6, 'Provide a clear title (at least 6 characters)').max(140),
  category: z.string().min(1, 'Select a complaint category'),
  description: z
    .string()
    .trim()
    .min(20, 'Please describe the issue in detail (at least 20 characters)')
    .max(3000),
  districtId: z.string().min(1, 'Select a district'),
  mandalId: z.string().min(1, 'Select a mandal'),
  villageId: z.string().min(1, 'Select a village'),
  wardId: z.string().min(1, 'Select a ward'),
  address: z.string().trim().min(8, 'Enter the full location address').max(400),
  landmark: z.string().trim().max(200).optional().default(''),
});

export const statusUpdateSchema = z
  .object({
    status: z.enum([
      'Received',
      'Under Review',
      'In Progress',
      'Action Taken',
      'Resolved',
      'Rejected',
      'Closed',
    ]),
    remarks: z.string().trim().min(5, 'Remarks are mandatory (at least 5 characters)').max(2000),
    visibility: z.enum(['public', 'internal']).default('public'),
    rejectionReason: z.string().trim().max(1000).optional(),
  })
  .refine(
    (d) => d.status !== 'Rejected' || (d.rejectionReason && d.rejectionReason.trim().length >= 10),
    {
      message: 'A clear rejection reason (at least 10 characters) is required when rejecting.',
      path: ['rejectionReason'],
    }
  );

export const reopenComplaintSchema = z.object({
  reason: z.string().trim().min(10, 'Explain why the issue needs to be reopened (at least 10 characters)').max(1000),
});

export const employeeCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  employeeId: z.string().trim().min(2, 'Employee ID is required').max(40),
  email: z.string().trim().email(),
  password: z
    .string()
    .min(8, 'Temporary password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Include at least one letter')
    .regex(/[0-9]/, 'Include at least one number'),
  mobileNumber: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number'),
  designationId: z.string().min(1, 'Select a designation'),
  departmentId: z.string().min(1, 'Select a department'),
  districtId: z.string().min(1, 'Select a district'),
  mandalId: z.string().optional().default(''),
  villageId: z.string().optional().default(''),
  wardId: z.string().optional().default(''),
});

export const adminCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  employeeId: z.string().trim().min(2).max(40),
  email: z.string().trim().email(),
  password: z
    .string()
    .min(10, 'Admin password must be at least 10 characters')
    .regex(/[A-Za-z]/, 'Include letters')
    .regex(/[0-9]/, 'Include numbers'),
  mobileNumber: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number'),
  districtId: z.string().optional().default(''),
  permissions: z.array(z.string()).min(1, 'Select at least one permission'),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(100),
  email: z.string().trim().email('Enter a valid email'),
  subject: z.string().trim().min(4, 'Enter a subject').max(150),
  message: z.string().trim().min(15, 'Enter your message (at least 15 characters)').max(2000),
});
