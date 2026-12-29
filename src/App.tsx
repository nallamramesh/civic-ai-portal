import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';

// Public Pages
import { HomePage } from '@/pages/public/HomePage';
import { AboutPage } from '@/pages/public/AboutPage';
import { ServicesPage } from '@/pages/public/ServicesPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { TrackComplaintPage } from '@/pages/public/TrackComplaintPage';
import { SubmitComplaintPublicPage } from '@/pages/public/SubmitComplaintPublicPage';
import { PolicyPage } from '@/pages/public/PolicyPage';
import { CitizenLoginPage } from '@/pages/public/CitizenLoginPage';
import { CitizenRegisterPage } from '@/pages/public/CitizenRegisterPage';
import { EmployeeLoginPage } from '@/pages/public/EmployeeLoginPage';
import { ForgotPasswordPage } from '@/pages/public/ForgotPasswordPage';

// Citizen Pages
import { CitizenShell } from '@/pages/citizen/CitizenShell';
import { CitizenOverviewPage } from '@/pages/citizen/CitizenOverviewPage';
import { SubmitComplaintPage } from '@/pages/citizen/SubmitComplaintPage';
import { MyComplaintsPage } from '@/pages/citizen/MyComplaintsPage';
import { CitizenTrackPage } from '@/pages/citizen/CitizenTrackPage';
import { CitizenComplaintDetailPage } from '@/pages/citizen/CitizenComplaintDetailPage';

// Employee Pages
import { EmployeeShell } from '@/pages/employee/EmployeeShell';
import { EmployeeOverviewPage } from '@/pages/employee/EmployeeOverviewPage';
import { EmployeeComplaintsPage } from '@/pages/employee/EmployeeComplaintsPage';
import { EmployeeComplaintDetailPage } from '@/pages/employee/EmployeeComplaintDetailPage';

// Admin Pages
import { AdminShell } from '@/pages/admin/AdminShell';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AdminEmployeesPage } from '@/pages/admin/AdminEmployeesPage';
import { AdminGeographyPage } from '@/pages/admin/AdminGeographyPage';
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage';
import { AdminEscalationPage } from '@/pages/admin/AdminEscalationPage';
import { AdminComplaintsPage } from '@/pages/admin/AdminComplaintsPage';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';

// Super Admin Pages
import { SuperAdminOverviewPage } from '@/pages/superadmin/SuperAdminOverviewPage';
import { SuperAdminAdminsPage } from '@/pages/superadmin/SuperAdminAdminsPage';
import { SuperAdminPermissionsPage } from '@/pages/superadmin/SuperAdminPermissionsPage';
import { SuperAdminAuditLogsPage } from '@/pages/superadmin/SuperAdminAuditLogsPage';
import { SuperAdminSettingsPage } from '@/pages/superadmin/SuperAdminSettingsPage';

// Shared Dashboard Views
import { SharedNotificationsView } from '@/pages/shared/SharedNotificationsView';
import { SharedProfileView } from '@/pages/shared/SharedProfileView';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/track" element={<TrackComplaintPage />} />
          <Route path="/submit-complaint" element={<SubmitComplaintPublicPage />} />
          <Route path="/privacy" element={<PolicyPage variant="privacy" />} />
          <Route path="/terms" element={<PolicyPage variant="terms" />} />
          <Route path="/help" element={<PolicyPage variant="help" />} />
          <Route path="/login" element={<CitizenLoginPage />} />
          <Route path="/register" element={<CitizenRegisterPage />} />
          <Route path="/employee/login" element={<EmployeeLoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Citizen Dashboard */}
          <Route path="/citizen" element={<ProtectedRoute allowedRoles={['citizen']}><CitizenOverviewPage /></ProtectedRoute>} />
          <Route path="/citizen/submit" element={<ProtectedRoute allowedRoles={['citizen']}><SubmitComplaintPage /></ProtectedRoute>} />
          <Route path="/citizen/complaints" element={<ProtectedRoute allowedRoles={['citizen']}><MyComplaintsPage /></ProtectedRoute>} />
          <Route path="/citizen/complaints/:id" element={<ProtectedRoute allowedRoles={['citizen']}><CitizenComplaintDetailPage /></ProtectedRoute>} />
          <Route path="/citizen/track" element={<ProtectedRoute allowedRoles={['citizen']}><CitizenTrackPage /></ProtectedRoute>} />
          <Route path="/citizen/notifications" element={<ProtectedRoute allowedRoles={['citizen']}><SharedNotificationsView shell={CitizenShell} /></ProtectedRoute>} />
          <Route path="/citizen/profile" element={<ProtectedRoute allowedRoles={['citizen']}><SharedProfileView shell={CitizenShell} /></ProtectedRoute>} />

          {/* Government Employee Dashboard */}
          <Route path="/employee" element={<ProtectedRoute allowedRoles={['employee']}><EmployeeOverviewPage /></ProtectedRoute>} />
          <Route path="/employee/complaints" element={<ProtectedRoute allowedRoles={['employee']}><EmployeeComplaintsPage /></ProtectedRoute>} />
          <Route path="/employee/complaints/:id" element={<ProtectedRoute allowedRoles={['employee']}><EmployeeComplaintDetailPage /></ProtectedRoute>} />
          <Route path="/employee/notifications" element={<ProtectedRoute allowedRoles={['employee']}><SharedNotificationsView shell={EmployeeShell} /></ProtectedRoute>} />
          <Route path="/employee/profile" element={<ProtectedRoute allowedRoles={['employee']}><SharedProfileView shell={EmployeeShell} /></ProtectedRoute>} />

          {/* Administrator Dashboard */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><AdminOverviewPage /></ProtectedRoute>} />
          <Route path="/admin/complaints" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><AdminComplaintsPage /></ProtectedRoute>} />
          <Route path="/admin/employees" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><AdminEmployeesPage /></ProtectedRoute>} />
          <Route path="/admin/geography" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><AdminGeographyPage /></ProtectedRoute>} />
          <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><AdminCategoriesPage /></ProtectedRoute>} />
          <Route path="/admin/escalation" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><AdminEscalationPage /></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><AdminAnalyticsPage /></ProtectedRoute>} />
          <Route path="/admin/notifications" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><SharedNotificationsView shell={AdminShell} /></ProtectedRoute>} />

          {/* Super Administrator Console */}
          <Route path="/super-admin" element={<ProtectedRoute allowedRoles={['super_admin']}><SuperAdminOverviewPage /></ProtectedRoute>} />
          <Route path="/super-admin/admins" element={<ProtectedRoute allowedRoles={['super_admin']}><SuperAdminAdminsPage /></ProtectedRoute>} />
          <Route path="/super-admin/permissions" element={<ProtectedRoute allowedRoles={['super_admin']}><SuperAdminPermissionsPage /></ProtectedRoute>} />
          <Route path="/super-admin/audit-logs" element={<ProtectedRoute allowedRoles={['super_admin']}><SuperAdminAuditLogsPage /></ProtectedRoute>} />
          <Route path="/super-admin/settings" element={<ProtectedRoute allowedRoles={['super_admin']}><SuperAdminSettingsPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
