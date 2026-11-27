import { useEffect, useState } from 'react';
import { profileApi, type ProviderKey } from './contracts';

export function useProviderKeys() {
  const [keys, setKeys] = useState<ProviderKey[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;
    void profileApi.list().then(
      (rows) => {
        if (current) setKeys(rows);
      },
      () => {
        if (current) setError(true);
      },
    );
    return () => {
      current = false;
    };
  }, [revision]);

  function reload() {
    setError(false);
    setRevision((value) => value + 1);
  }

  async function change(operation: () => Promise<unknown>) {
    setBusy(true);
    setError(false);
    try {
      await operation();
      try {
        setKeys(await profileApi.list());
      } catch {
        setKeys(null);
        setError(true);
      }
    } catch (cause) {
      setError(true);
      throw cause;
    } finally {
      setBusy(false);
    }
  }

  return { keys, error, busy, reload, change };
}
