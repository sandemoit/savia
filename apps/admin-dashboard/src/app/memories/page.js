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
  memberId: '',
  category: '',
  content: '',
  importance: 1,
};

export default function MemoriesPage() {
  const [memories, setMemories] = useState([]);
  const [members, setMembers] = useState([]);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState(defaultForm);

  async function loadData() {
    setError('');
    try {
      const [memoryResult, memberResult] = await Promise.all([
        apiRequest('/api/memories?limit=100'),
        apiRequest('/api/members?limit=100'),
      ]);
      setMemories(memoryResult.data || []);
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

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      memberId: item.memberId || '',
      category: item.category || '',
      content: item.content || '',
      importance: item.importance || 1,
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const payload = {
      memberId: form.memberId,
      category: form.category,
      content: form.content,
      importance: Number(form.importance),
    };

    try {
      if (editingId) {
        await apiRequest(`/api/memories/${editingId}`, { method: 'PUT', body: payload });
      } else {
        await apiRequest('/api/memories', { method: 'POST', body: payload });
      }
      clearForm();
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this memory?')) {
      return;
    }
    try {
      await apiRequest(`/api/memories/${id}`, { method: 'DELETE' });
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
          <CardTitle>{editingId ? 'Edit Memory' : 'Add Memory'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <div>
              <Label className="mb-2 block">Member</Label>
              <select
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                required
                value={form.memberId}
                onChange={(e) => updateField('memberId', e.target.value)}
              >
                <option value="">Select member</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>
            <Field label="Category">
              <Input value={form.category} onChange={(e) => updateField('category', e.target.value)} />
            </Field>
            <Field className="md:col-span-2" label="Content">
              <Textarea
                required
                value={form.content}
                onChange={(e) => updateField('content', e.target.value)}
              />
            </Field>
            <Field label="Importance (1-10)">
              <Input
                min={1}
                max={10}
                type="number"
                value={form.importance}
                onChange={(e) => updateField('importance', e.target.value)}
              />
            </Field>
            {error ? <p className="md:col-span-2 text-sm text-red-600">{error}</p> : null}
            <div className="flex gap-2 md:col-span-2">
              <Button type="submit">{editingId ? 'Update Memory' : 'Create Memory'}</Button>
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
          <CardTitle>Memories</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Content</TableHead>
                <TableHead>Importance</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {memories.map((memory) => (
                <TableRow key={memory.id}>
                  <TableCell>{memory.member?.name || '-'}</TableCell>
                  <TableCell>{memory.category || '-'}</TableCell>
                  <TableCell className="max-w-md truncate">{memory.content}</TableCell>
                  <TableCell>{memory.importance}</TableCell>
                  <TableCell className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => startEdit(memory)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(memory.id)}>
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
