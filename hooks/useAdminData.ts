import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { TaxType, UserProfile } from '@/types/database';

export function useAdminData() {
  const [taxTypes, setTaxTypes] = useState<TaxType[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      setError(null);
      const [taxData, usersData] = await Promise.all([
        supabase.from('tax_types').select('*').order('name'),
        supabase.from('user_profiles').select('*').order('created_at', {
          ascending: false,
        }),
      ]);

      if (taxData.error) throw taxData.error;
      if (usersData.error) throw usersData.error;

      setTaxTypes(taxData.data || []);
      setAllUsers(usersData.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const addTaxType = async (formData: {
    name: string;
    description: string;
    frequency: 'monthly' | 'yearly';
    due_day: number;
    due_month: number | null;
    penalty_note: string;
  }) => {
    try {
      const { error: insertError } = await supabase
        .from('tax_types')
        .insert({
          name: formData.name,
          description: formData.description,
          frequency: formData.frequency,
          due_day: formData.due_day,
          due_month: formData.due_month,
          penalty_note: formData.penalty_note,
        });

      if (insertError) throw insertError;
      await fetchAdminData();
    } catch (err: any) {
      throw new Error(err.message || 'Failed to add tax type');
    }
  };

  const deleteTaxType = async (taxTypeId: string) => {
    try {
      const { error: updateError } = await supabase
        .from('tax_types')
        .update({ is_active: false })
        .eq('id', taxTypeId);

      if (updateError) throw updateError;
      await fetchAdminData();
    } catch (err: any) {
      throw new Error(err.message || 'Failed to delete tax type');
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  return {
    taxTypes,
    allUsers,
    loading,
    error,
    refresh: fetchAdminData,
    addTaxType,
    deleteTaxType,
  };
}
