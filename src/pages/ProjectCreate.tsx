import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { errorMessage } from '../api';
import { useProjects } from '../projects';
import {
  Button,
  Card,
  ErrorBanner,
  Field,
  Input,
  PageHeader,
  Textarea,
} from '../components/ui';

function extractInvitationToken(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';

  const match = trimmed.match(/[?&]token=([^&\s]+)/);
  if (match) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }

  return trimmed;
}

export default function ProjectCreate() {
  const navigate = useNavigate();
  const { createProject, projects } = useProjects();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [invitationInput, setInvitationInput] = useState('');
  const [invitationError, setInvitationError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await createProject({
        name: name.trim(),
        description: description.trim() ? description.trim() : null,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenInvitation = (event: FormEvent) => {
    event.preventDefault();
    const token = extractInvitationToken(invitationInput);

    if (!token) {
      setInvitationError('Paste the invitation link or token you received.');
      return;
    }

    setInvitationError('');
    navigate(`/invitations/accept?token=${encodeURIComponent(token)}`);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={projects.length === 0 ? 'Welcome to ManNa' : 'Create a new project'}
        description={projects.length === 0
          ? 'Create your first project to become its Admin, or open an invitation you received from another project.'
          : 'You will become the project Admin. You can invite Managers and Members after the project is created.'}
      />
      <Card>
        <h2 className="mb-4 text-lg font-semibold text-foreground">Create a project</h2>
        <ErrorBanner message={error} />
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Project name" htmlFor="project-name">
            <Input
              id="project-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={200}
              placeholder="e.g. Website redesign"
              required
            />
          </Field>
          <Field label="Description" hint="Optional context for your team." htmlFor="project-description">
            <Textarea
              id="project-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={2000}
              placeholder="What is this project about?"
            />
          </Field>
          <div className="flex justify-end gap-2">
            {projects.length > 0 && (
              <Button variant="secondary" onClick={() => navigate('/dashboard')}>
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create project'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="mt-6">
        <h2 className="mb-1 text-lg font-semibold text-foreground">Have an invitation?</h2>
        <p className="text-sm text-muted-foreground">
          Paste the invitation link from your email, or just the token, to review and accept it.
        </p>
        <ErrorBanner message={invitationError} />
        <form onSubmit={handleOpenInvitation} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Input
            value={invitationInput}
            onChange={(event) => setInvitationInput(event.target.value)}
            placeholder="Invitation link or token"
            aria-label="Invitation link or token"
            className="flex-1"
          />
          <Button type="submit" variant="secondary">Open invitation</Button>
        </form>
      </Card>
    </div>
  );
}
