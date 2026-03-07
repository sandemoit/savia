'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const STORAGE_KEY = 'savia_admin_token';

export function AdminTokenGate() {
  const [token, setToken] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) || '';
    if (saved) {
      setReady(true);
    }
  }, []);

  function handleSave(event) {
    event.preventDefault();
    if (!token.trim()) {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, token.trim());
    setReady(true);
    window.location.reload();
  }

  function handleReset() {
    window.localStorage.removeItem(STORAGE_KEY);
    setReady(false);
    setToken('');
    window.location.reload();
  }

  if (!ready) {
    return (
      <div className="mb-5 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="mb-3 font-medium">Masukkan admin token untuk mengakses API SAVIA.</p>
        <form className="flex flex-wrap items-center gap-2" onSubmit={handleSave}>
          <Input
            placeholder="ADMIN_TOKEN"
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <Button size="sm" type="submit">
            Simpan Token
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="mb-5 flex items-center justify-end">
      <Button size="sm" type="button" variant="outline" onClick={handleReset}>
        Ganti Token
      </Button>
    </div>
  );
}