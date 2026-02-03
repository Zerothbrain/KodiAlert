import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ReminderLog } from '@/types/database';

export function useReminders(userId: string | undefined) {
  const [reminders, setReminders] = useState<ReminderLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReminders = async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('reminders_log')
        .select('*')
        .eq('user_id', userId)
        .order('sent_at', { ascending: false });

      if (fetchError) throw fetchError;
      setReminders(data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load reminders');
    } finally {
      setLoading(false);
    }
  };

  const refresh = async () => {
    setLoading(true);
    await fetchReminders();
  };

  useEffect(() => {
    fetchReminders();
  }, [userId]);

  return { reminders, loading, error, refresh };
}
