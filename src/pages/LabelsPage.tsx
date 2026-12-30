import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { errorMessage, createLabel, deleteLabel, getLabels, updateLabel } from '../api';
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
} from '../components/ui';
import type { TaskLabel } from '../types';

export default function LabelsPage() {
  const { activeProject } = useProjects();

  const [labels, setLabels] = useState<TaskLabel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [color, setColor] = useState('#6366f1');
  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('#6366f1');

  const project = activeProject;
  const projectId = project?.id;
  const canManage = project?.currentUserRole === 'Admin' || project?.currentUserRole === 'Manager';

  const loadLabels = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const loaded = await getLabels(projectId);
      setLabels(loaded);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadLabels();
  }, [loadLabels]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!projectId) return;
    setCreating(true);
    try {
      const created = await createLabel(projectId, { name: name.trim(), color });
      setLabels((prev) => [...prev, created]);
      setName('');
      setColor('#6366f1');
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
      const updated = await updateLabel(projectId, editId, { name: editName.trim(), color: editColor });
      setLabels((prev) => prev.map((l) => (l.id === editId ? updated : l)));
      setEditId(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (labelId: string) => {
    if (!projectId) return;
    if (!window.confirm('Delete this label? Tasks using it will keep their other labels.')) return;
    try {
      await deleteLabel(projectId, labelId);
      setLabels((prev) => prev.filter((l) => l.id !== labelId));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (!project) return null;
  if (loading) return <Spinner label="Loading labels..." />;

  return (
    <div>
      <PageHeader
        title="Labels"
        description={`Manage color-coded labels for tasks in ${project.name}.`}
        actions={
          canManage && (
            <Button onClick={() => setEditId(null)}>New label</Button>
          )
        }
      />

      <ErrorBanner message={error} />

      {canManage && (
        <Card className="mb-6">
          <form onSubmit={editId ? handleUpdate : handleCreate} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <Field label="Name" htmlFor="label-name">
                <Input
                  id="label-name"
                  value={editId ? editName : name}
                  onChange={(event) => {
                    if (editId) setEditName(event.target.value);
                    else setName(event.target.value);
                  }}
                  placeholder="e.g. Bug, Feature, Docs"
                  required
                  maxLength={100}
                />
              </Field>
              <Field label="Color" htmlFor="label-color">
                <Input
                  id="label-color"
                  type="color"
                  value={editId ? editColor : color}
                  onChange={(event) => {
                    if (editId) setEditColor(event.target.value);
                    else setColor(event.target.value);
                  }}
                  className="h-9 w-10 p-0 border-none bg-transparent cursor-pointer"
                />
              </Field>
              <Button type="submit" disabled={creating}>
                {creating ? 'Saving...' : editId ? 'Save changes' : 'Create label'}
              </Button>
              {editId && (
                <Button variant="secondary" type="button" onClick={() => setEditId(null)}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>
      )}

      {labels.length === 0 ? (
        <EmptyState
          title="No labels yet"
          description={canManage ? 'Create your first label to categorize tasks.' : 'There are no labels in this project.'}
        />
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-border">
            {labels.map((label) => (
              <li key={label.id} className="px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-block w-6 h-6 rounded-full border border-border"
                      style={{ backgroundColor: label.color }}
                    />
                    <span className="text-sm font-medium text-foreground truncate">
                      {label.name}
                    </span>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setEditId(label.id);
                          setEditName(label.name);
                          setEditColor(label.color);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => handleDelete(label.id)}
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
