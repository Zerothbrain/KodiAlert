import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminData } from '@/hooks/useAdminData';
import {
  LogOut,
  User,
  Shield,
  Plus,
  X,
  AlertCircle,
  Check,
} from 'lucide-react-native';

export default function SettingsScreen() {
  const { profile, signOut } = useAuth();
  const { taxTypes, allUsers, loading, error: adminError, addTaxType, deleteTaxType } = useAdminData();
  const [loadingOp, setLoadingOp] = useState(false);
  const [showTaxModal, setShowTaxModal] = useState(false);
  const [showUsersModal, setShowUsersModal] = useState(false);
  const [newTaxForm, setNewTaxForm] = useState({
    name: '',
    description: '',
    frequency: 'monthly' as 'monthly' | 'yearly',
    due_day: '',
    due_month: '',
    penalty_note: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleLogout = async () => {
    try {
      setLoadingOp(true);
      await signOut();
      router.replace('/login');
    } catch (err: any) {
      setError(err.message || 'Failed to logout');
    } finally {
      setLoadingOp(false);
    }
  };

  const handleAddTaxType = async () => {
    if (!newTaxForm.name || !newTaxForm.description || !newTaxForm.due_day) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setLoadingOp(true);
      await addTaxType({
        name: newTaxForm.name,
        description: newTaxForm.description,
        frequency: newTaxForm.frequency,
        due_day: parseInt(newTaxForm.due_day),
        due_month:
          newTaxForm.frequency === 'yearly'
            ? parseInt(newTaxForm.due_month || '1')
            : null,
        penalty_note: newTaxForm.penalty_note,
      });

      setSuccess('Tax type added successfully');
      setShowTaxModal(false);
      setNewTaxForm({
        name: '',
        description: '',
        frequency: 'monthly',
        due_day: '',
        due_month: '',
        penalty_note: '',
      });
      setTimeout(() => setSuccess(null), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to add tax type');
    } finally {
      setLoadingOp(false);
    }
  };

  const handleDeleteTaxType = async (taxTypeId: string) => {
    try {
      await deleteTaxType(taxTypeId);
    } catch (err: any) {
      setError(err.message || 'Failed to delete tax type');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView style={styles.content}>
        {error && (
          <View style={styles.errorContainer}>
            <AlertCircle size={20} color="#DC2626" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {adminError && (
          <View style={styles.errorContainer}>
            <AlertCircle size={20} color="#DC2626" />
            <Text style={styles.errorText}>{adminError}</Text>
          </View>
        )}

        {success && (
          <View style={styles.successContainer}>
            <Check size={20} color="#059669" />
            <Text style={styles.successText}>{success}</Text>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <User size={20} color="#374151" />
            <Text style={styles.sectionTitle}>Profile</Text>
          </View>

          <View style={styles.profileCard}>
            <View style={styles.profileRow}>
              <Text style={styles.profileLabel}>Name</Text>
              <Text style={styles.profileValue}>{profile?.full_name}</Text>
            </View>
            <View style={styles.profileRow}>
              <Text style={styles.profileLabel}>Email</Text>
              <Text style={styles.profileValue}>{profile?.email}</Text>
            </View>
            <View style={styles.profileRow}>
              <Text style={styles.profileLabel}>Phone</Text>
              <Text style={styles.profileValue}>{profile?.phone_number}</Text>
            </View>
            {profile?.business_name && (
              <View style={styles.profileRow}>
                <Text style={styles.profileLabel}>Business</Text>
                <Text style={styles.profileValue}>{profile.business_name}</Text>
              </View>
            )}
            {profile?.tin && (
              <View style={styles.profileRow}>
                <Text style={styles.profileLabel}>TIN</Text>
                <Text style={styles.profileValue}>{profile.tin}</Text>
              </View>
            )}
            <View style={styles.profileRow}>
              <Text style={styles.profileLabel}>Account Type</Text>
              <Text style={styles.profileValue}>
                {profile?.user_type
                  .charAt(0)
                  .toUpperCase() + profile?.user_type.slice(1)}
              </Text>
            </View>
          </View>
        </View>

        {profile?.is_admin && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Shield size={20} color="#374151" />
              <Text style={styles.sectionTitle}>Admin Panel</Text>
            </View>

            <View style={styles.adminCards}>
              <TouchableOpacity
                style={styles.adminCard}
                onPress={() => setShowTaxModal(true)}
              >
                <Plus size={24} color="#2563EB" />
                <Text style={styles.adminCardTitle}>Manage Tax Types</Text>
                <Text style={styles.adminCardSubtitle}>
                  {taxTypes.length} active tax types
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.adminCard}
                onPress={() => setShowUsersModal(true)}
              >
                <User size={24} color="#2563EB" />
                <Text style={styles.adminCardTitle}>View Users</Text>
                <Text style={styles.adminCardSubtitle}>
                  {allUsers.length} total users
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            disabled={loadingOp}
          >
            {loadingOp ? (
              <ActivityIndicator color="#DC2626" />
            ) : (
              <>
                <LogOut size={20} color="#DC2626" />
                <Text style={styles.logoutButtonText}>Logout</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal visible={showTaxModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Manage Tax Types</Text>
              <TouchableOpacity onPress={() => setShowTaxModal(false)}>
                <X size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <View style={styles.formSection}>
                <Text style={styles.formTitle}>Add New Tax Type</Text>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Name *</Text>
                  <TextInput
                    style={styles.input}
                    value={newTaxForm.name}
                    onChangeText={(text) =>
                      setNewTaxForm({ ...newTaxForm, name: text })
                    }
                    placeholder="e.g., VAT"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Description *</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={newTaxForm.description}
                    onChangeText={(text) =>
                      setNewTaxForm({ ...newTaxForm, description: text })
                    }
                    placeholder="Describe this tax type"
                    multiline
                  />
                </View>

                <View style={styles.formRow}>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Frequency</Text>
                    <View style={styles.radioGroup}>
                      {['monthly', 'yearly'].map((freq) => (
                        <TouchableOpacity
                          key={freq}
                          style={[
                            styles.radioButton,
                            newTaxForm.frequency === freq &&
                              styles.radioButtonActive,
                          ]}
                          onPress={() =>
                            setNewTaxForm({
                              ...newTaxForm,
                              frequency: freq as 'monthly' | 'yearly',
                            })
                          }
                        >
                          <Text
                            style={[
                              styles.radioButtonText,
                              newTaxForm.frequency === freq &&
                                styles.radioButtonTextActive,
                            ]}
                          >
                            {freq.charAt(0).toUpperCase() + freq.slice(1)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>

                <View style={styles.formRow}>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={styles.label}>Due Day *</Text>
                    <TextInput
                      style={styles.input}
                      value={newTaxForm.due_day}
                      onChangeText={(text) =>
                        setNewTaxForm({ ...newTaxForm, due_day: text })
                      }
                      placeholder="e.g., 20"
                      keyboardType="number-pad"
                    />
                  </View>
                  {newTaxForm.frequency === 'yearly' && (
                    <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                      <Text style={styles.label}>Month</Text>
                      <TextInput
                        style={styles.input}
                        value={newTaxForm.due_month}
                        onChangeText={(text) =>
                          setNewTaxForm({ ...newTaxForm, due_month: text })
                        }
                        placeholder="e.g., 6"
                        keyboardType="number-pad"
                      />
                    </View>
                  )}
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Penalty Note</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={newTaxForm.penalty_note}
                    onChangeText={(text) =>
                      setNewTaxForm({ ...newTaxForm, penalty_note: text })
                    }
                    placeholder="Describe penalties for late filing"
                    multiline
                  />
                </View>

                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    loadingOp && styles.submitButtonDisabled,
                  ]}
                  onPress={handleAddTaxType}
                  disabled={loadingOp}
                >
                  {loadingOp ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.submitButtonText}>Add Tax Type</Text>
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.formSection}>
                <Text style={styles.formTitle}>
                  Current Tax Types ({taxTypes.length})
                </Text>

                {loading ? (
                  <ActivityIndicator color="#2563EB" />
                ) : (
                  taxTypes.map((taxType) => (
                    <View key={taxType.id} style={styles.taxTypeItem}>
                      <View>
                        <Text style={styles.taxTypeItemName}>
                          {taxType.name}
                        </Text>
                        <Text style={styles.taxTypeItemFrequency}>
                          {taxType.frequency === 'monthly'
                            ? `Monthly - ${taxType.due_day}th`
                            : `Yearly - ${taxType.due_day}/${taxType.due_month}`}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleDeleteTaxType(taxType.id)}
                      >
                        <X size={20} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowTaxModal(false)}
              >
                <Text style={styles.modalCloseButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showUsersModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Users ({allUsers.length})</Text>
              <TouchableOpacity onPress={() => setShowUsersModal(false)}>
                <X size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              {loading ? (
                <ActivityIndicator color="#2563EB" />
              ) : (
                allUsers.map((user) => (
                  <View key={user.id} style={styles.userItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.userName}>{user.full_name}</Text>
                      <Text style={styles.userEmail}>{user.email}</Text>
                      <Text style={styles.userPhone}>{user.phone_number}</Text>
                      <View style={styles.userTypeBadges}>
                        <View
                          style={[
                            styles.typeBadge,
                            {
                              backgroundColor:
                                user.user_type === 'individual'
                                  ? '#DBEAFE'
                                  : user.user_type === 'business'
                                    ? '#DBEAFE'
                                    : '#FEE2E2',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.typeBadgeText,
                              {
                                color:
                                  user.user_type === 'individual'
                                    ? '#1E40AF'
                                    : user.user_type === 'business'
                                      ? '#1E40AF'
                                      : '#991B1B',
                              },
                            ]}
                          >
                            {user.user_type.toUpperCase()}
                          </Text>
                        </View>
                        {user.is_admin && (
                          <View style={styles.adminBadge}>
                            <Text style={styles.adminBadgeText}>ADMIN</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowUsersModal(false)}
              >
                <Text style={styles.modalCloseButtonText}>Close</Text>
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
  header: {
    backgroundColor: '#fff',
    padding: 16,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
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
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 8,
  },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    overflow: 'hidden',
  },
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  profileLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  profileValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
  },
  adminCards: {
    gap: 12,
  },
  adminCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  adminCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 8,
  },
  adminCardSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  logoutButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#DC2626',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutButtonText: {
    color: '#DC2626',
    fontSize: 16,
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
  formSection: {
    marginBottom: 32,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  radioGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  radioButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    alignItems: 'center',
  },
  radioButtonActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  radioButtonText: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '500',
  },
  radioButtonTextActive: {
    color: '#fff',
  },
  submitButton: {
    backgroundColor: '#2563EB',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  taxTypeItem: {
    backgroundColor: '#F9FAFB',
    padding: 14,
    borderRadius: 6,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taxTypeItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  taxTypeItemFrequency: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  userItem: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  userEmail: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
  },
  userPhone: {
    fontSize: 13,
    color: '#6B7280',
  },
  userTypeBadges: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  adminBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  adminBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#991B1B',
  },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  modalCloseButton: {
    backgroundColor: '#2563EB',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
