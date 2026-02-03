import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Obligation, TaxType } from '@/types/database';

export function useObligations() {
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [taxTypes, setTaxTypes] = useState<TaxType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setError(null);
      const [obligationsData, taxTypesData] = await Promise.all([
        supabase
          .from('obligations')
          .select('*')
          .eq('is_active', true)
          .order('next_due_date', { ascending: true }),
        supabase.from('tax_types').select('*').eq('is_active', true),
      ]);

      if (obligationsData.error) throw obligationsData.error;
      if (taxTypesData.error) throw taxTypesData.error;

      setObligations(obligationsData.data || []);
      setTaxTypes(taxTypesData.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const deleteObligation = async (obligationId: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('obligations')
        .update({ is_active: false })
        .eq('id', obligationId);

      if (deleteError) throw deleteError;
      await fetchData();
    } catch (err: any) {
      throw new Error(err.message || 'Failed to delete obligation');
    }
  };

  const addObligations = async (obligationData: any[]) => {
    try {
      const { error: insertError } = await supabase
        .from('obligations')
        .insert(obligationData);

      if (insertError) throw insertError;
      await fetchData();
    } catch (err: any) {
      throw new Error(err.message || 'Failed to add obligations');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return {
    obligations,
    taxTypes,
    loading,
    error,
    refresh: fetchData,
    deleteObligation,
    addObligations,
  };
}
