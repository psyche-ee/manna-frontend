import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  apiFetch,
  clearActiveProjectId,
  errorMessage,
  getActiveProjectId,
  setActiveProjectId,
} from './api';
import { useAuth } from './auth';
import type { CreateProjectRequest, ProjectSummary } from './types';

interface ProjectsContextValue {
  projects: ProjectSummary[];
  activeProject: ProjectSummary | null;
  loading: boolean;
  hasLoaded: boolean;
  error: string;
  refresh: () => Promise<ProjectSummary[]>;
  selectProject: (projectId: string | null) => void;
  createProject: (request: CreateProjectRequest) => Promise<ProjectSummary>;
  archiveProject: (projectId: string) => Promise<void>;
}

const ProjectsContext = createContext<ProjectsContextValue | null>(null);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [activeProjectId, setActiveProjectState] = useState<string | null>(() => getActiveProjectId());
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState('');

  const loadProjects = useCallback(async (): Promise<ProjectSummary[]> => {
    if (!session) {
      setProjects([]);
      setActiveProjectState(null);
      clearActiveProjectId();
      setLoading(false);
      setHasLoaded(false);
      return [];
    }

    setLoading(true);
    setHasLoaded(false);
    setError('');

    try {
      const data = await apiFetch<ProjectSummary[]>('/api/projects');
      setProjects(data);

      const storedId = getActiveProjectId();
      const preferred = data.find((project) => project.id === storedId)
        ?? data[0]
        ?? null;

      if (preferred) {
        setActiveProjectState(preferred.id);
        setActiveProjectId(preferred.id);
      } else {
        setActiveProjectState(null);
        clearActiveProjectId();
      }

      return data;
    } catch (err) {
      setError(errorMessage(err));
      return [];
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [session]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const selectProject = useCallback((projectId: string | null) => {
    if (!projectId) {
      setActiveProjectState(null);
      clearActiveProjectId();
      return;
    }

    setActiveProjectState(projectId);
    setActiveProjectId(projectId);
  }, []);

  const createProject = useCallback(async (request: CreateProjectRequest): Promise<ProjectSummary> => {
    const created = await apiFetch<ProjectSummary>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(request),
    });

    setActiveProjectId(created.id);
    await loadProjects();
    return created;
  }, [loadProjects]);

  const archiveProject = useCallback(async (projectId: string) => {
    await apiFetch<void>(`/api/projects/${projectId}`, { method: 'DELETE' });
    await loadProjects();
  }, [loadProjects]);

  const activeProject = useMemo(
    () => projects.find((project) => project.id === activeProjectId) ?? null,
    [projects, activeProjectId],
  );

  const value = useMemo<ProjectsContextValue>(() => ({
    projects,
    activeProject,
    loading,
    hasLoaded,
    error,
    refresh: loadProjects,
    selectProject,
    createProject,
    archiveProject,
  }), [projects, activeProject, loading, hasLoaded, error, loadProjects, selectProject, createProject, archiveProject]);

  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>;
}

export function useProjects(): ProjectsContextValue {
  const context = useContext(ProjectsContext);
  if (!context) throw new Error('useProjects must be used inside ProjectsProvider.');
  return context;
}
