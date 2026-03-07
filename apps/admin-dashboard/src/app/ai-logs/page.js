'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const PAGE_SIZE = 10;

export default function AiLogsPage() {
  const [page, setPage] = useState(1);
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setError('');
      try {
        const result = await apiRequest(`/api/ai-logs?page=${page}&limit=${PAGE_SIZE}`);
        setLogs(result.data || []);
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
          <CardTitle>AI Response Logs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          {logs.map((log) => (
            <article key={log.id} className="space-y-3 rounded-md border border-border bg-background p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{log.model || 'unknown-model'}</Badge>
                <Badge variant="muted">{log.latencyMs || 0} ms</Badge>
                <span className="text-xs text-muted-foreground">
                  {new Date(log.createdAt).toLocaleString('id-ID')}
                </span>
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Prompt</p>
                <p className="max-h-24 overflow-hidden text-sm">{log.prompt || '-'}</p>
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Response</p>
                <p className="text-sm">{log.response || '-'}</p>
              </div>
            </article>
          ))}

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
