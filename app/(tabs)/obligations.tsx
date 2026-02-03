import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useObligations } from '@/hooks/useObligations';
import { calculateNextDueDate, formatDate } from '@/utils/dateUtils';
import { Plus, X, Check, AlertCircle } from 'lucide-react-native';

export default function ObligationsScreen() {
  const { user } = useAuth();
  const {
    obligations,
    taxTypes,
    loading,
    error: loadError,
    refresh,
    deleteObligation,
    addObligations,
  } = useObligations();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedTaxTypes, setSelectedTaxTypes] = useState<string[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const toggleTaxType = (taxTypeId: string) => {
    setSelectedTaxTypes((prev) =>
      prev.includes(taxTypeId)
        ? prev.filter((id) => id !== taxTypeId)
        : [...prev, taxTypeId]
    );
  };

  const handleAddObligations = async () => {
    if (!user) return;

    const newTaxTypeIds = selectedTaxTypes.filter(
      (id) => !obligations.some((o) => o.tax_type_id === id)
    );

    if (newTaxTypeIds.length === 0) {
      setError('No new tax types selected');
      return;
    }

    setModalLoading(true);
    setError(null);

    try {
      const newObligations = newTaxTypeIds.map((taxTypeId) => {
        const taxType = taxTypes.find((t) => t.id === taxTypeId);
        const nextDueDate = calculateNextDueDate(
          taxType!.frequency,
          taxType!.due_day,
          taxType!.due_month
        );

        return {
          user_id: user.id,
          tax_type_id: taxTypeId,
          next_due_date: nextDueDate,
          is_active: true,
        };
      });

      await addObligations(newObligations);
      setSuccess(`Added ${newTaxTypeIds.length} tax obligation(s)`);
      setShowModal(false);
      setSelectedTaxTypes([]);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to add obligations');
    } finally {
      setModalLoading(false);
    }
  };

  const handleDeleteObligation = async (obligationId: string) => {
    try {
      await deleteObligation(obligationId);
    } catch (err: any) {
      setError(err.message || 'Failed to delete obligation');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  const displayError = error || loadError;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tax Obligations</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            setError(null);
            setShowModal(true);
            const existingIds = obligations.map((o) => o.tax_type_id);
            setSelectedTaxTypes(existingIds);
          }}
        >
          <Plus size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {displayError && (
          <View style={styles.errorContainer}>
            <AlertCircle size={20} color="#DC2626" />
            <Text style={styles.errorText}>{displayError}</Text>
          </View>
        )}

        {success && (
          <View style={styles.successContainer}>
            <Check size={20} color="#059669" />
            <Text style={styles.successText}>{success}</Text>
          </View>
        )}

        {obligations.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>No tax obligations yet</Text>
            <Text style={styles.emptyStateText}>
              Start by adding your applicable tax types
            </Text>
            <TouchableOpacity
              style={styles.emptyStateButton}
              onPress={() => setShowModal(true)}
            >
              <Text style={styles.emptyStateButtonText}>Add Obligation</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.obligationsList}>
            {obligations.map((obligation) => {
              const taxType = taxTypes.find((t) => t.id === obligation.tax_type_id);
              return (
                <View key={obligation.id} style={styles.obligationItem}>
                  <View style={styles.obligationInfo}>
                    <Text style={styles.obligationName}>{taxType?.name}</Text>
                    <Text style={styles.obligationDetails}>
                      Next Due: {formatDate(obligation.next_due_date)}
                    </Text>
                    <Text style={styles.obligationFrequency}>
                      {taxType?.frequency === 'monthly'
                        ? 'Monthly'
                        : 'Yearly'}{' '}
                      filing
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteObligation(obligation.id)}
                    style={styles.deleteButton}
                  >
                    <X size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Tax Obligations</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <X size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                Select the tax types that apply to you
              </Text>

              {taxTypes.map((taxType) => {
                const isSelected = selectedTaxTypes.includes(taxType.id);
                const isExisting = obligations.some(
                  (o) => o.tax_type_id === taxType.id
                );

                return (
                  <TouchableOpacity
                    key={taxType.id}
                    style={[
                      styles.taxTypeCard,
                      isSelected && styles.taxTypeCardSelected,
                      isExisting && styles.taxTypeCardDisabled,
                    ]}
                    onPress={() => !isExisting && toggleTaxType(taxType.id)}
                    disabled={isExisting}
                  >
                    <View style={styles.taxTypeHeader}>
                      <View style={styles.taxTypeCheckbox}>
                        {(isSelected || isExisting) && (
                          <Check size={16} color="#fff" />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.taxTypeName}>{taxType.name}</Text>
                        <Text style={styles.taxTypeFrequency}>
                          {taxType.frequency === 'monthly'
                            ? `Monthly - Due on the ${taxType.due_day}th`
                            : `Yearly - Due on ${taxType.due_day} June`}
                        </Text>
                      </View>
                      {isExisting && (
                        <Text style={styles.existingBadge}>Added</Text>
                      )}
                    </View>
                    <Text style={styles.taxTypePenalty}>
                      {taxType.penalty_note}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowModal(false)}
              >
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalSubmitButton,
                  modalLoading && styles.modalSubmitButtonDisabled,
                ]}
                onPress={handleAddObligations}
                disabled={modalLoading}
              >
                {modalLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalSubmitButtonText}>
                    Add Selected
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#fff',
    padding: 16,
    paddingTop: 60,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  addButton: {
    backgroundColor: '#2563EB',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 12,
    margin: 16,
    borderRadius: 8,
  },
  errorText: {
    color: '#DC2626',
    marginLeft: 8,
    flex: 1,
  },
  successContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D1FAE5',
    padding: 12,
    margin: 16,
    borderRadius: 8,
  },
  successText: {
    color: '#059669',
    marginLeft: 8,
    flex: 1,
  },
  obligationsList: {
    padding: 16,
    gap: 12,
  },
  obligationItem: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  obligationInfo: {
    flex: 1,
  },
  obligationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  obligationDetails: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 4,
  },
  obligationFrequency: {
    fontSize: 12,
    color: '#6B7280',
  },
  deleteButton: {
    padding: 8,
  },
  emptyState: {
    backgroundColor: '#fff',
    padding: 48,
    margin: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyStateButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyStateButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '90%',
    paddingTop: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  taxTypeCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  taxTypeCardSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#F0F9FF',
  },
  taxTypeCardDisabled: {
    opacity: 0.6,
  },
  taxTypeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  taxTypeCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  taxTypeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  taxTypeFrequency: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  taxTypePenalty: {
    fontSize: 12,
    color: '#DC2626',
    marginLeft: 36,
  },
  existingBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  modalCancelButtonText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  modalSubmitButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#2563EB',
  },
  modalSubmitButtonDisabled: {
    opacity: 0.6,
  },
  modalSubmitButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
