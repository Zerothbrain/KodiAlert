export function getDaysUntilDate(dateString: string): number {
  const targetDate = new Date(dateString);
  const today = new Date();
  targetDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const diffTime = targetDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function getDeadlineColor(daysUntil: number): {
  bg: string;
  text: string;
  border: string;
} {
  if (daysUntil < 0) {
    return {
      bg: '#FEE2E2',
      text: '#DC2626',
      border: '#FCA5A5',
    };
  } else if (daysUntil === 0) {
    return {
      bg: '#FEF3C7',
      text: '#D97706',
      border: '#FCD34D',
    };
  } else if (daysUntil <= 3) {
    return {
      bg: '#FED7AA',
      text: '#EA580C',
      border: '#FDBA74',
    };
  } else if (daysUntil <= 7) {
    return {
      bg: '#FEF3C7',
      text: '#CA8A04',
      border: '#FDE047',
    };
  } else {
    return {
      bg: '#D1FAE5',
      text: '#059669',
      border: '#6EE7B7',
    };
  }
}

export function getDeadlineLabel(daysUntil: number): string {
  if (daysUntil < 0) {
    return `Overdue by ${Math.abs(daysUntil)} day${Math.abs(daysUntil) !== 1 ? 's' : ''}`;
  } else if (daysUntil === 0) {
    return 'Due Today';
  } else if (daysUntil === 1) {
    return 'Due Tomorrow';
  } else {
    return `${daysUntil} days left`;
  }
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function calculateNextDueDate(
  frequency: 'monthly' | 'yearly',
  dueDay: number,
  dueMonth?: number | null
): string {
  const today = new Date();
  let nextDate = new Date();

  if (frequency === 'monthly') {
    nextDate.setDate(dueDay);
    if (nextDate <= today) {
      nextDate.setMonth(nextDate.getMonth() + 1);
    }
  } else if (frequency === 'yearly' && dueMonth) {
    nextDate.setMonth(dueMonth - 1);
    nextDate.setDate(dueDay);
    if (nextDate <= today) {
      nextDate.setFullYear(nextDate.getFullYear() + 1);
    }
  }

  return nextDate.toISOString().split('T')[0];
}
