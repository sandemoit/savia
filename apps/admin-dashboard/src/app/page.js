'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const EMPTY_TOTALS = {
  members: 0,
  memories: 0,
  pendingReminders: 0,
  messagesToday: 0,
  aiLogsToday: 0,
};

export default function DashboardPage() {
  const [totals, setTotals] = useState(EMPTY_TOTALS);
  const [recentMessages, setRecentMessages] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const result = await apiRequest('/api/stats');
        setTotals(result.totals || EMPTY_TOTALS);
        setRecentMessages(result.recentMessages || []);
      } catch (err) {
        setError(err.message);
      }
    }

    load();
  }, []);

  return (
    <section className="space-y-6">
      {error ? (
        <Card>
          <CardContent className="pt-5 text-sm text-red-600">{error}</CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Family Members" value={totals.members} />
        <StatCard label="Memories" value={totals.memories} />
        <StatCard label="Pending Reminders" value={totals.pendingReminders} />
        <StatCard label="Messages Today" value={totals.messagesToday} />
        <StatCard label="AI Logs Today" value={totals.aiLogsToday} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Recent Chat Activity <Badge variant="muted">Latest 10</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentMessages.length === 0 ? (
              <p className="text-sm text-muted-foreground">No messages yet.</p>
            ) : (
              recentMessages.map((item) => (
                <div key={item.id} className="rounded-md border border-border bg-background p-3">
                  <div className="mb-1 flex items-center justify-between gap-3">
                    <p className="font-medium">{item.senderName || 'Unknown Sender'}</p>
                    <span className="text-xs text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{item.message || '-'}</p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function StatCard({ label, value }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
