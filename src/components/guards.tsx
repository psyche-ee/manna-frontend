import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth';
import { useProjects } from '../projects';
import { Spinner } from './ui';

export function RequireAuth() {
  const { session } = useAuth();
  const location = useLocation();

  if (!session) {
    return (
      <Navigate
        to="/login"
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    );
  }

  return <Outlet />;
}

export function GuestOnly() {
  const { session } = useAuth();
  if (session) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

export function RequireProject() {
  const { activeProject, loading, hasLoaded } = useProjects();

  if (!activeProject && (loading || !hasLoaded)) {
    return <Spinner label="Loading projects..." />;
  }

  if (!activeProject) {
    return <Navigate to="/projects/new" replace />;
  }

  return <Outlet />;
}

export function RequireAdmin() {
  const { activeProject } = useProjects();
  if (activeProject?.currentUserRole !== 'Admin') {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

export function RequireManagerOrAdmin() {
  const { activeProject } = useProjects();
  if (activeProject?.currentUserRole !== 'Admin' && activeProject?.currentUserRole !== 'Manager') {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}
