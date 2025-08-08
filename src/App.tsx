import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/context/authContext"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { Toaster } from "sonner"
import LoginPage from "@/pages/auth/login"
import RegisterPage from "@/pages/auth/register"
import ForgotPasswordPage from "@/pages/auth/forgot-password"
import ResetPasswordPage from "@/pages/auth/reset-password"
import Dashboard from "@/pages/dashboard"
import ProfilePage from "@/pages/profile"
import ProjectsPage from "@/pages/project/project"
import TaskPage from "@/pages/task"
import { PlaceholderPage } from "@/pages/placeholder-page"
import { AppLayout } from "@/components/layouts/app-layout"
import { useAuth } from "@/context/authContext"
import ProjectDetailsPage from "@/pages/project/project_details"
import InvitationsPage from "@/pages/invitations"
import MeetingPage from "@/pages/meeting"
import FinancesPage from "@/pages/finances"
import InvoicePage from "@/pages/invoice"

// Protected route component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

// Protected layout that checks authentication
const ProtectedLayout = () => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return <AppLayout />;
};

function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
      <AuthProvider>
        <BrowserRouter>
          <Toaster 
            position="top-right"
            richColors
            expand={true}
            closeButton
            duration={1000}
          />
          <Routes>
            {/* Auth routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            
            {/* Protected app routes */}
            <Route element={<ProtectedLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/meeting" element={<MeetingPage />} />
              <Route path="/products" element={<PlaceholderPage />} />
              <Route path="/finances" element={<FinancesPage />} />
              <Route path="/invoice" element={<InvoicePage />} />
              <Route path="/tasks" element={<TaskPage />} />
              <Route path="/completed" element={<PlaceholderPage />} />
              <Route path="/database" element={<PlaceholderPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
              <Route path="/users" element={<PlaceholderPage />} />
              <Route path="/files" element={<PlaceholderPage />} />
              <Route path="/help" element={<PlaceholderPage />} />
              <Route path="/settings" element={<PlaceholderPage />} />
              <Route path="/invitations" element={<InvitationsPage />} />
            </Route>
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App