import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth';
import { ProjectsProvider } from './projects';
import { ThemeProvider } from './theme';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import {
  GuestOnly,
  RequireAdmin,
  RequireAuth,
  RequireManagerOrAdmin,
  RequireProject,
} from './components/guards';

const Activity = lazy(() => import('./pages/Activity'));
const Activate = lazy(() => import('./pages/Activate'));
const AccountPassword = lazy(() => import('./pages/AccountPassword'));
const AuthCallback = lazy(() => import('./pages/AuthCallback'));
const CalendarView = lazy(() => import('./pages/CalendarView'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Invitations = lazy(() => import('./pages/Invitations'));
const InvitationAccept = lazy(() => import('./pages/InvitationAccept'));
const KanbanBoard = lazy(() => import('./pages/KanbanBoard'));
const LabelsPage = lazy(() => import('./pages/LabelsPage'));
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const Members = lazy(() => import('./pages/Members'));
const MyTasks = lazy(() => import('./pages/MyTasks'));
const Notifications = lazy(() => import('./pages/Notifications'));
const ProjectCreate = lazy(() => import('./pages/ProjectCreate'));
const ProjectDashboard = lazy(() => import('./pages/ProjectDashboard'));
const ProjectSettings = lazy(() => import('./pages/ProjectSettings'));
const Register = lazy(() => import('./pages/Register'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const TemplatesPage = lazy(() => import('./pages/TemplatesPage'));
const TaskCreate = lazy(() => import('./pages/TaskCreate'));
const TaskDetail = lazy(() => import('./pages/TaskDetail'));
const Tasks = lazy(() => import('./pages/Tasks'));

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <ProjectsProvider>
            <Suspense
              fallback={(
                <div className="flex min-h-svh items-center justify-center px-6">
                  <Spinner label="Loading..." />
                </div>
              )}
            >
              <Routes>
                <Route path="/" element={<Landing />} />

                <Route element={<GuestOnly />}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                </Route>

                <Route path="/invitations/accept" element={<InvitationAccept />} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/activate" element={<Activate />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                <Route element={<RequireAuth />}>
                  <Route element={<Layout />}>
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/projects/new" element={<ProjectCreate />} />
                    <Route path="/account/password" element={<AccountPassword />} />
                    <Route path="/mytasks" element={<MyTasks />} />

                    <Route element={<RequireProject />}>
                      <Route path="/dashboard" element={<ProjectDashboard />} />
                      <Route path="/tasks" element={<Tasks />} />
                      <Route path="/tasks/kanban" element={<KanbanBoard />} />
                      <Route path="/tasks/calendar" element={<CalendarView />} />
                      <Route path="/tasks/:id" element={<TaskDetail />} />
                      <Route path="/members" element={<Members />} />
                      <Route path="/labels" element={<LabelsPage />} />
                      <Route path="/templates" element={<TemplatesPage />} />

                      <Route element={<RequireManagerOrAdmin />}>
                        <Route path="/tasks/new" element={<TaskCreate />} />
                        <Route path="/activity" element={<Activity />} />
                      </Route>

                      <Route element={<RequireAdmin />}>
                        <Route path="/invitations" element={<Invitations />} />
                        <Route path="/settings" element={<ProjectSettings />} />
                      </Route>
                    </Route>
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </ProjectsProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
