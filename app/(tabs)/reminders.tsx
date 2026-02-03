import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useReminders } from '@/hooks/useReminders';
import { AlertCircle, Check, Clock } from 'lucide-react-native';

export default function RemindersScreen() {
  const { user } = useAuth();
  const { reminders, loading, error, refresh } = useReminders(user?.id);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const getReminderIcon = (status: string) => {
    switch (status) {
      case 'sent':
        return <Check size={20} color="#059669" />;
      case 'failed':
        return <AlertCircle size={20} color="#DC2626" />;
      default:
        return <Clock size={20} color="#F59E0B" />;
    }
  };

  const getReminderTypeLabel = (type: string) => {
    switch (type) {
      case '7_days':
        return '7 days before';
      case '3_days':
        return '3 days before';
      case 'due_today':
        return 'Due today';
      default:
        return type;
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Reminder History</Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {error && (
          <View style={styles.errorContainer}>
            <AlertCircle size={20} color="#DC2626" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {reminders.length === 0 ? (
          <View style={styles.emptyState}>
            <Clock size={48} color="#D1D5DB" />
            <Text style={styles.emptyStateTitle}>No reminders yet</Text>
            <Text style={styles.emptyStateText}>
              Reminders will appear here once they are sent
            </Text>
          </View>
        ) : (
          <View style={styles.remindersList}>
            {reminders.map((reminder) => (
              <View key={reminder.id} style={styles.reminderCard}>
                <View style={styles.reminderHeader}>
                  <View style={styles.reminderIcon}>
                    {getReminderIcon(reminder.sms_status)}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.reminderType}>
                      {getReminderTypeLabel(reminder.reminder_type)}
                    </Text>
                    <Text style={styles.reminderTime}>
                      {formatDateTime(reminder.sent_at)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          reminder.sms_status === 'sent'
                            ? '#D1FAE5'
                            : reminder.sms_status === 'failed'
                              ? '#FEE2E2'
                              : '#FEF3C7',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color:
                            reminder.sms_status === 'sent'
                              ? '#059669'
                              : reminder.sms_status === 'failed'
                                ? '#DC2626'
                                : '#CA8A04',
                        },
                      ]}
                    >
                      {reminder.sms_status.charAt(0).toUpperCase() +
                        reminder.sms_status.slice(1)}
                    </Text>
                  </View>
                </View>
                <View style={styles.reminderMessage}>
                  <Text style={styles.reminderMessageText}>
                    {reminder.sms_message}
                  </Text>
                </View>
                <Text style={styles.reminderDueDate}>
                  Due: {new Date(reminder.due_date).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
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
  remindersList: {
    padding: 16,
    gap: 12,
  },
  reminderCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#2563EB',
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  reminderIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  reminderType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  reminderTime: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  reminderMessage: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 6,
    marginBottom: 12,
  },
  reminderMessageText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 18,
  },
  reminderDueDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
});
