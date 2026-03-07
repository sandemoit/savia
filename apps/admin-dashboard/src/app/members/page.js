'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const defaultForm = {
  name: '',
  nickname: '',
  phone: '',
  role: '',
  traits: '{}',
  preferences: '{}',
  speakingStyle: '{}',
};

export default function MembersPage() {
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadMembers() {
    setLoading(true);
    setError('');
    try {
      const result = await apiRequest('/api/members?limit=100');
      setMembers(result.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMembers();
  }, []);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function selectEdit(member) {
    setEditingId(member.id);
    setForm({
      name: member.name || '',
      nickname: member.nickname || '',
      phone: member.phone || '',
      role: member.role || '',
      traits: JSON.stringify(member.traits || {}, null, 2),
      preferences: JSON.stringify(member.preferences || {}, null, 2),
      speakingStyle: JSON.stringify(member.speakingStyle || {}, null, 2),
    });
  }

  function clearForm() {
    setEditingId('');
    setForm(defaultForm);
  }

  function parseJsonField(value, fieldName) {
    if (!value.trim()) {
      return null;
    }
    try {
      return JSON.parse(value);
    } catch (_error) {
      throw new Error(`${fieldName} must be valid JSON`);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    let payload;
    try {
      payload = {
        name: form.name,
        nickname: form.nickname,
        phone: form.phone,
        role: form.role,
        traits: parseJsonField(form.traits, 'traits'),
        preferences: parseJsonField(form.preferences, 'preferences'),
        speakingStyle: parseJsonField(form.speakingStyle, 'speakingStyle'),
      };
    } catch (err) {
      setError(err.message);
      return;
    }

    try {
      if (editingId) {
        await apiRequest(`/api/members/${editingId}`, { method: 'PUT', body: payload });
      } else {
        await apiRequest('/api/members', { method: 'POST', body: payload });
      }
      clearForm();
      await loadMembers();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm('Delete this member?');
    if (!confirmed) {
      return;
    }

    try {
      await apiRequest(`/api/members/${id}`, { method: 'DELETE' });
      if (editingId === id) {
        clearForm();
      }
      await loadMembers();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{editingId ? 'Edit Family Member' : 'Add Family Member'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <Field label="Name">
              <Input required value={form.name} onChange={(e) => updateField('name', e.target.value)} />
            </Field>
            <Field label="Nickname">
              <Input value={form.nickname} onChange={(e) => updateField('nickname', e.target.value)} />
            </Field>
            <Field label="Phone">
              <Input value={form.phone} onChange={(e) => updateField('phone', e.target.value)} />
            </Field>
            <Field label="Role">
              <Input value={form.role} onChange={(e) => updateField('role', e.target.value)} />
            </Field>
            <Field className="md:col-span-2" label="Traits (JSON)">
              <Textarea value={form.traits} onChange={(e) => updateField('traits', e.target.value)} />
            </Field>
            <Field className="md:col-span-2" label="Preferences (JSON)">
              <Textarea value={form.preferences} onChange={(e) => updateField('preferences', e.target.value)} />
            </Field>
            <Field className="md:col-span-2" label="Speaking Style (JSON)">
              <Textarea value={form.speakingStyle} onChange={(e) => updateField('speakingStyle', e.target.value)} />
            </Field>

            {error ? <p className="md:col-span-2 text-sm text-red-600">{error}</p> : null}

            <div className="flex gap-2 md:col-span-2">
              <Button type="submit">{editingId ? 'Update Member' : 'Create Member'}</Button>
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
          <CardTitle>Family Members</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? <p className="text-sm text-muted-foreground">Loading...</p> : null}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>{member.name}</TableCell>
                  <TableCell>{member.phone || '-'}</TableCell>
                  <TableCell>{member.role || '-'}</TableCell>
                  <TableCell className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => selectEdit(member)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(member.id)}>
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
