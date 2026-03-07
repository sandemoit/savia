'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const defaultForm = {
  title: '',
  description: '',
  remindAt: '',
  recurrence: '',
  targetMember: '',
  done: false,
};

export default function RemindersPage() {
  const [members, setMembers] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    setError('');
    try {
      const [reminderResult, memberResult] = await Promise.all([
        apiRequest('/api/reminders?limit=100'),
        apiRequest('/api/members?limit=100'),
      ]);
      setReminders(reminderResult.data || []);
      setMembers(memberResult.data || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function clearForm() {
    setEditingId('');
    setForm(defaultForm);
  }

  function startEdit(reminder) {
    setEditingId(reminder.id);
    setForm({
      title: reminder.title || '',
      description: reminder.description || '',
      remindAt: reminder.remindAt ? new Date(reminder.remindAt).toISOString().slice(0, 16) : '',
      recurrence: reminder.recurrence || '',
      targetMember: reminder.targetMember || '',
      done: Boolean(reminder.done),
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const payload = {
      title: form.title,
      description: form.description,
      remindAt: form.remindAt ? new Date(form.remindAt).toISOString() : null,
      recurrence: form.recurrence,
      targetMember: form.targetMember || null,
      done: Boolean(form.done),
    };

    try {
      if (editingId) {
        await apiRequest(`/api/reminders/${editingId}`, { method: 'PUT', body: payload });
      } else {
        await apiRequest('/api/reminders', { method: 'POST', body: payload });
      }
      clearForm();
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this reminder?')) {
      return;
    }
    try {
      await apiRequest(`/api/reminders/${id}`, { method: 'DELETE' });
      if (editingId === id) {
        clearForm();
      }
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{editingId ? 'Edit Reminder' : 'Create Reminder'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <Field label="Title">
              <Input required value={form.title} onChange={(e) => updateField('title', e.target.value)} />
            </Field>
            <Field label="Recurrence">
              <Input value={form.recurrence} onChange={(e) => updateField('recurrence', e.target.value)} />
            </Field>
            <Field className="md:col-span-2" label="Description">
              <Textarea value={form.description} onChange={(e) => updateField('description', e.target.value)} />
            </Field>
            <Field label="Remind At">
              <Input
                type="datetime-local"
                value={form.remindAt}
                onChange={(e) => updateField('remindAt', e.target.value)}
              />
            </Field>
            <div>
              <Label className="mb-2 block">Target Member</Label>
              <select
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                value={form.targetMember}
                onChange={(e) => updateField('targetMember', e.target.value)}
              >
                <option value="">No target</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input
                checked={form.done}
                type="checkbox"
                onChange={(e) => updateField('done', e.target.checked)}
              />
              Mark as done
            </label>
            {error ? <p className="md:col-span-2 text-sm text-red-600">{error}</p> : null}
            <div className="flex gap-2 md:col-span-2">
              <Button type="submit">{editingId ? 'Update Reminder' : 'Create Reminder'}</Button>
              {editingId ? (
                <Button type="button" variant="outline" onClick={clearForm}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Reminders</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Remind At</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reminders.map((reminder) => (
                <TableRow key={reminder.id}>
                  <TableCell>{reminder.title}</TableCell>
                  <TableCell>{reminder.member?.name || '-'}</TableCell>
                  <TableCell>
                    {reminder.remindAt ? new Date(reminder.remindAt).toLocaleString('id-ID') : '-'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={reminder.done ? 'success' : 'warning'}>
                      {reminder.done ? 'Done' : 'Pending'}
                    </Badge>
                  </TableCell>
                  <TableCell className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => startEdit(reminder)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(reminder.id)}>
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  );
}

function Field({ label, className, children }) {
  return (
    <div className={className}>
      <Label className="mb-2 block">{label}</Label>
      {children}
    </div>
  );
}
