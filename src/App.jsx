import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider, useAuth } from './context/AuthContext'

import DashboardLayout from './components/DashboardLayout'

// Authentication pages
import Login from './pages/Login'
import Register from './pages/Register'
import RecruiterRegister from './pages/RecruiterRegister'

// Student pages
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'
import Jobs from './pages/Jobs'
import JobDetails from './pages/JobDetails'
import MyApplications from './pages/MyApplications'
import SavedJobs from './pages/SavedJobs'
import StudentSettings from './pages/StudentSettings'
import StudentNotifications from './pages/StudentNotifications'

// Recruiter pages
import RecruiterDashboard from './pages/RecruiterDashboard'
import RecruiterJobs from './pages/RecruiterJobs'
import RecruiterApplicants from './pages/RecruiterApplicants'
import RecruiterAnalytics from './pages/RecruiterAnalytics'
import RecruiterCompany from './pages/RecruiterCompany'
import RecruiterSettings from './pages/RecruiterSettings'
import ApplyJob from './pages/ApplyJob'

// Admin pages
import AdminDashboard from './pages/AdminDashboard'
import AdminStudents from './pages/AdminStudents'
import AdminRecruiters from './pages/AdminRecruiters'
import AdminApplications from './pages/AdminApplications'
import AdminJobs from './pages/AdminJobs'
import AdminReports from './pages/AdminReports'
import AdminSettings from './pages/AdminSettings'
import CreateJob from './pages/CreateJob'

// Loading screen
function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7FC] dark:bg-[#101828]">
      <div className="text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
        <p className="mt-4 text-sm text-slate-500">
          Loading your workspace...
        </p>
      </div>
    </div>
  )
}

// Redirect according to account role
function RoleRedirect() {
  const {
    profile,
    loading,
    profileLoading,
    isAuthenticated,
  } = useAuth()

  if (loading || profileLoading) {
    return <LoadingScreen />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <p className="text-sm text-red-600">
          Your profile could not be loaded. Please contact the administrator.
        </p>
      </div>
    )
  }

  if (profile.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />
  }

  if (profile.role === 'recruiter') {
    return <Navigate to="/recruiter/dashboard" replace />
  }

  return <Navigate to="/student/dashboard" replace />
}

// Role protection
function RoleGuard({ allowedRole, children }) {
  const {
    profile,
    loading,
    profileLoading,
    isAuthenticated,
  } = useAuth()

  if (loading || profileLoading) {
    return <LoadingScreen />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!profile) {
    return <Navigate to="/dashboard" replace />
  }

  if (profile.role !== allowedRole) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

// Student workspace wrapper
function StudentPage({ children }) {
  return (
    <RoleGuard allowedRole="student">
      <DashboardLayout>
        {children}
      </DashboardLayout>
    </RoleGuard>
  )
}

// Recruiter workspace wrapper
function RecruiterPage({ children }) {
  return (
    <RoleGuard allowedRole="recruiter">
      {children}
    </RoleGuard>
  )
}

// Admin workspace wrapper
function AdminPage({ children }) {
  return (
    <RoleGuard allowedRole="admin">
      {children}
    </RoleGuard>
  )
}

// Application routes
function AppRoutes() {
  return (
    <Routes>

      {/* PUBLIC ROUTES */}

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route
        path="/recruiter/register"
        element={<RecruiterRegister />}
      />

      {/* GENERAL REDIRECTS */}

      <Route path="/" element={<RoleRedirect />} />

      <Route
        path="/dashboard"
        element={<RoleRedirect />}
      />

      {/* STUDENT WORKSPACE */}

      <Route
        path="/student/dashboard"
        element={
          <StudentPage>
            <Dashboard />
          </StudentPage>
        }
      />

      <Route
        path="/profile"
        element={
          <StudentPage>
            <Profile />
          </StudentPage>
        }
      />

      <Route
        path="/jobs"
        element={
          <StudentPage>
            <Jobs />
          </StudentPage>
        }
      />

      <Route
        path="/jobs/:id"
        element={
          <StudentPage>
            <JobDetails />
          </StudentPage>
        }
      />

      <Route
        path="/student/applications"
        element={
          <StudentPage>
            <MyApplications />
          </StudentPage>
        }
      />

      <Route
        path="/student/saved-jobs"
        element={
          <StudentPage>
            <SavedJobs />
          </StudentPage>
        }
      />
      <Route
  path="/jobs/:id/apply"
  element={
    <StudentPage>
      <ApplyJob />
    </StudentPage>
  }
/>

      {/* STUDENT NOTIFICATIONS */}

      <Route
        path="/student/notifications"
        element={
          <StudentPage>
            <StudentNotifications />
          </StudentPage>
        }
      />

      {/* STUDENT SETTINGS */}

      <Route
        path="/student/settings"
        element={
          <StudentPage>
            <StudentSettings />
          </StudentPage>
        }
      />

      {/* RECRUITER WORKSPACE */}

      <Route
        path="/recruiter/dashboard"
        element={
          <RecruiterPage>
            <RecruiterDashboard />
          </RecruiterPage>
        }
      />
      <Route
  path="/recruiter/jobs/new"
  element={
    <RecruiterPage>
      <CreateJob />
    </RecruiterPage>
  }
/>

      <Route
        path="/recruiter/jobs"
        element={
          <RecruiterPage>
            <RecruiterJobs />
          </RecruiterPage>
        }
      />

      <Route
        path="/recruiter/applicants"
        element={
          <RecruiterPage>
            <RecruiterApplicants />
          </RecruiterPage>
        }
      />

      <Route
        path="/recruiter/analytics"
        element={
          <RecruiterPage>
            <RecruiterAnalytics />
          </RecruiterPage>
        }
      />

      <Route
        path="/recruiter/company"
        element={
          <RecruiterPage>
            <RecruiterCompany />
          </RecruiterPage>
        }
      />

      <Route
        path="/recruiter/settings"
        element={
          <RecruiterPage>
            <RecruiterSettings />
          </RecruiterPage>
        }
      />

      {/* ADMIN WORKSPACE */}

      <Route
        path="/admin/dashboard"
        element={
          <AdminPage>
            <AdminDashboard />
          </AdminPage>
        }
      />

      <Route
        path="/admin/students"
        element={
          <AdminPage>
            <AdminStudents />
          </AdminPage>
        }
      />

      <Route
        path="/admin/recruiters"
        element={
          <AdminPage>
            <AdminRecruiters />
          </AdminPage>
        }
      />

      <Route
        path="/admin/applications"
        element={
          <AdminPage>
            <AdminApplications />
          </AdminPage>
        }
      />

      <Route
        path="/admin/jobs"
        element={
          <AdminPage>
            <AdminJobs />
          </AdminPage>
        }
      />

      <Route
        path="/admin/reports"
        element={
          <AdminPage>
            <AdminReports />
          </AdminPage>
        }
      />

      <Route
        path="/admin/settings"
        element={
          <AdminPage>
            <AdminSettings />
          </AdminPage>
        }
      />

      {/* FALLBACK */}

      <Route
        path="*"
        element={<Navigate to="/dashboard" replace />}
      />

    </Routes>
  )
}

// Main application
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}