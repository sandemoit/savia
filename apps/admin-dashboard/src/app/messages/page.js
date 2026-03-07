'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const PAGE_SIZE = 20;

export default function MessagesPage() {
  const [page, setPage] = useState(1);
  const [messages, setMessages] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setError('');
      try {
        const result = await apiRequest(`/api/messages?page=${page}&limit=${PAGE_SIZE}`);
        setMessages(result.data || []);
        setPagination(result.pagination || { page: 1, totalPages: 1 });
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, [page]);

  return (
    <section className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Chat Logs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Sender</TableHead>
                <TableHead>Group</TableHead>
                <TableHead>Message</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {messages.map((message) => (
                <TableRow key={message.id}>
                  <TableCell>{new Date(message.createdAt).toLocaleString('id-ID')}</TableCell>
                  <TableCell>{message.senderName || '-'}</TableCell>
                  <TableCell>{message.groupId || '-'}</TableCell>
                  <TableCell className="max-w-xl truncate">{message.message || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                disabled={page <= 1}
                size="sm"
                variant="outline"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              >
                Previous
              </Button>
              <Button
                disabled={page >= (pagination.totalPages || 1)}
                size="sm"
                variant="outline"
                onClick={() => setPage((prev) => prev + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
