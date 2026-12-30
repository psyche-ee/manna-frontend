import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { errorMessage, createTemplate, deleteTemplate, getTemplates, updateTemplate } from '../api';
import { useProjects } from '../projects';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Input,
  PageHeader,
  Spinner,
  Textarea,
} from '../components/ui';
import type { TaskPriority, TaskTemplate } from '../types';

const allPriorities: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

const priorityLabel = (p: TaskPriority | null): string => {
  if (!p) return 'Medium';
  switch (p) {
    case 'Low': return 'Low';
    case 'Medium': return 'Medium';
    case 'High': return 'High';
    case 'Urgent': return 'Urgent';
    default: return p;
  }
};

export default function TemplatesPage() {
  const { activeProject } = useProjects();

  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [estimatedEffort, setEstimatedEffort] = useState('');
  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('Medium');
  const [editEstimatedEffort, setEditEstimatedEffort] = useState('');

  const project = activeProject;
  const projectId = project?.id;
  const canManage = project?.currentUserRole === 'Admin' || project?.currentUserRole === 'Manager';

  const loadTemplates = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const loaded = await getTemplates(projectId);
      setTemplates(loaded);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!projectId) return;
    setCreating(true);
    try {
      const created = await createTemplate(projectId, {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        estimatedEffort: estimatedEffort ? parseInt(estimatedEffort, 10) : undefined,
      });
      setTemplates((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setEstimatedEffort('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (event: FormEvent) => {
    event.preventDefault();
    if (!projectId || !editId) return;
    setCreating(true);
    try {
      const updated = await updateTemplate(projectId, editId, {
        title: editTitle.trim(),
        description: editDescription.trim() || null,
        priority: editPriority,
        estimatedEffort: editEstimatedEffort ? parseInt(editEstimatedEffort, 10) : undefined,
      });
      setTemplates((prev) => prev.map((t) => (t.id === editId ? updated : t)));
      setEditId(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (templateId: string) => {
    if (!projectId) return;
    if (!window.confirm('Delete this template?')) return;
    try {
      await deleteTemplate(projectId, templateId);
      setTemplates((prev) => prev.filter((t) => t.id !== templateId));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (!project) return null;
  if (loading) return <Spinner label="Loading templates..." />;

  return (
    <div>
      <PageHeader
        title="Task Templates"
        description={`Save and reuse task templates in ${project.name}.`}
        actions={
          canManage && (
            <Button onClick={() => setEditId(null)}>New template</Button>
          )
        }
      />

      <ErrorBanner message={error} />

      {canManage && (
        <Card className="mb-6">
          <form onSubmit={editId ? handleUpdate : handleCreate} className="space-y-3">
            <Field label="Title" htmlFor="template-title">
              <Input
                id="template-title"
                value={editId ? editTitle : title}
                onChange={(event) => {
                  if (editId) setEditTitle(event.target.value);
                  else setTitle(event.target.value);
                }}
                placeholder="e.g. Weekly report"
                required
                maxLength={300}
              />
            </Field>
            <Field label="Description" htmlFor="template-description">
              <Textarea
                id="template-description"
                value={editId ? editDescription : description}
                onChange={(event) => {
                  if (editId) setEditDescription(event.target.value);
                  else setDescription(event.target.value);
                }}
                placeholder="Template description..."
                maxLength={4000}
              />
            </Field>
            <Field label="Priority" htmlFor="template-priority">
              <select
                id="template-priority"
                value={editId ? editPriority : priority}
                onChange={(event) => {
                  if (editId) setEditPriority(event.target.value as TaskPriority);
                  else setPriority(event.target.value as TaskPriority);
                }}
                className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {allPriorities.map((p) => (
                  <option key={p} value={p}>{priorityLabel(p)}</option>
                ))}
              </select>
            </Field>
            <Field label="Estimated effort" htmlFor="template-effort" hint="Optional number.">
              <Input
                id="template-effort"
                type="number"
                min="0"
                value={editId ? editEstimatedEffort : estimatedEffort}
                onChange={(event) => {
                  if (editId) setEditEstimatedEffort(event.target.value);
                  else setEstimatedEffort(event.target.value);
                }}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setEditId(null)}
                disabled={creating}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? 'Saving...' : editId ? 'Save changes' : 'Create template'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {templates.length === 0 ? (
        <EmptyState
          title="No templates yet"
          description={canManage ? 'Create your first task template.' : 'There are no templates in this project.'}
          action={
            canManage && (
              <Button onClick={() => setEditId(null)}>Create template</Button>
            )
          }
        />
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-border">
            {templates.map((template) => (
              <li key={template.id} className="px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground truncate">{template.title}</h3>
                    {template.description && (
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-1">
                        {template.description}
                      </p>
                    )}
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{priorityLabel(template.priority)}</span>
                      {template.estimatedEffort != null && <span>• {template.estimatedEffort} pts</span>}
                    </div>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setEditId(template.id);
                          setEditTitle(template.title);
                          setEditDescription(template.description ?? '');
                          setEditPriority(template.priority ?? 'Medium');
                          setEditEstimatedEffort(template.estimatedEffort?.toString() ?? '');
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => handleDelete(template.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
