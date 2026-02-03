# Reminder System Technical Documentation

## Overview

The KodiKomply reminder system automatically tracks tax deadlines and sends SMS notifications at key intervals to prevent late filings.

## Architecture

### Components

1. **Process Reminders Edge Function** (`supabase/functions/process-reminders/`)
   - Runs daily (via external cron service)
   - Fetches all active user obligations
   - Calculates days until deadline
   - Identifies when reminders should be sent
   - Prevents duplicate reminders
   - Queues SMS messages

2. **Send SMS Edge Function** (`supabase/functions/send-sms/`)
   - Abstracted SMS provider interface
   - Supports multiple SMS providers
   - Handles delivery status tracking
   - Logs all messages to database

3. **Database Tables**
   - `obligations`: User tax filing obligations
   - `reminders_log`: Complete audit trail of all reminders
   - `user_profiles`: User contact information

## Reminder Logic

### Trigger Points

Reminders are sent on three specific timings:

```
Due Date: 20th January
- 27th December: 7-day reminder
- 17th January: 3-day reminder
- 20th January: Due today reminder
```

### Deadline Calculation

For monthly taxes:
```typescript
const dueDate = new Date();
dueDate.setDate(TAX_DUE_DAY); // e.g., 20 for VAT
if (dueDate <= today) {
  dueDate.setMonth(dueDate.getMonth() + 1);
}
```

For yearly taxes:
```typescript
const dueDate = new Date();
dueDate.setMonth(MONTH - 1); // 0-indexed
dueDate.setDate(DUE_DAY);
if (dueDate <= today) {
  dueDate.setFullYear(dueDate.getFullYear() + 1);
}
```

### Duplicate Prevention

The system checks for existing reminders before sending:
```sql
SELECT id FROM reminders_log
WHERE obligation_id = ?
  AND reminder_type = ?
  AND due_date = ?
```

This prevents duplicate reminders if:
- The process runs multiple times per day
- Previous send failed and is retried
- System is restarted

## Setting Up Daily Execution

### Option 1: External Cron Service (Recommended)

Use a cron service like EasyCron or ncrontab:

```bash
POST https://your-project.supabase.co/functions/v1/process-reminders
Authorization: Bearer YOUR_SERVICE_KEY
```

Schedule: Daily at 8:00 AM UTC

### Option 2: GitHub Actions

Create `.github/workflows/reminder-cron.yml`:

```yaml
name: Daily Tax Reminders

on:
  schedule:
    - cron: '0 8 * * *'  # 8 AM UTC daily

jobs:
  send-reminders:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger reminder function
        run: |
          curl -X POST \
            https://your-project.supabase.co/functions/v1/process-reminders \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_SERVICE_KEY }}"
```

### Option 3: Supabase Database Webhooks + External Function

Supabase doesn't have native cron, so use an external service to call the edge function.

## SMS Provider Configuration

### Provider Details

#### Beem (Tanzania-based)

```env
SMS_PROVIDER=beem
BEEM_API_KEY=your_api_key
BEEM_API_SECRET=your_api_secret
BEEM_SENDER_ID=KODIKOMPLY
```

API: `https://apisms.beem.africa/v1/send`

#### NextSMS

```env
SMS_PROVIDER=nextsms
NEXTSMS_API_KEY=your_api_key
NEXTSMS_SENDER_ID=KODIKOMPLY
```

API: `https://messaging-service.co.tz/api/sms/v1/text/single`

#### Africa's Talking

```env
SMS_PROVIDER=africas_talking
AFRICAS_TALKING_API_KEY=your_api_key
AFRICAS_TALKING_USERNAME=your_username
AFRICAS_TALKING_SENDER_ID=KODIKOMPLY
```

API: `https://api.africastalking.com/version1/messaging`

### Setting Credentials in Supabase

1. Go to Supabase Dashboard
2. Navigate to your project
3. Go to Settings → Edge Functions → Secrets
4. Add environment variables:

```
SMS_PROVIDER=beem
BEEM_API_KEY=...
BEEM_API_SECRET=...
```

5. Redeploy the `send-sms` edge function to apply changes

## SMS Message Format

### Example Messages

**7-day reminder:**
```
TRA Reminder: VAT for ABC Traders (TIN 123456789) is due on 20 Jan. Late filing attracts penalties of TZS 200,000 plus 2% monthly interest.
```

**3-day reminder:**
```
URGENT: VAT for ABC Traders (TIN 123456789) due in 3 days (20 Jan). File now to avoid penalties.
```

**Due today:**
```
FINAL NOTICE: VAT for ABC Traders (TIN 123456789) is due TODAY. File immediately to avoid penalties.
```

### Message Construction

```typescript
const businessInfo = obligation.user_profiles.business_name
  ? `for ${obligation.user_profiles.business_name}`
  : '';

const tinInfo = obligation.user_profiles.tin
  ? ` (TIN ${obligation.user_profiles.tin})`
  : '';

const message = `TRA Reminder: ${tax_type_name} ${businessInfo}${tinInfo} is due on ${formatted_date}. ${penalty_note}`;
```

## Monitoring & Logging

### Check Reminder Logs

```sql
SELECT * FROM reminders_log
WHERE user_id = 'user_id'
ORDER BY sent_at DESC
LIMIT 50;

-- Check failed deliveries
SELECT * FROM reminders_log
WHERE sms_status = 'failed'
ORDER BY sent_at DESC;

-- Check today's reminders
SELECT * FROM reminders_log
WHERE DATE(sent_at) = CURRENT_DATE;
```

### Monitor Edge Function Logs

Supabase Dashboard → Functions → process-reminders → Logs

### Alert Conditions

Set up alerts for:
- High failure rate (>5% failed sends)
- Zero reminders processed for 2+ days
- Function execution timeout
- SMS provider API errors

## Performance Optimization

### Database Indexes

Already created in migration:
```sql
CREATE INDEX idx_obligations_user_id ON obligations(user_id);
CREATE INDEX idx_obligations_next_due_date ON obligations(next_due_date);
CREATE INDEX idx_reminders_log_obligation_id ON reminders_log(obligation_id);
CREATE INDEX idx_reminders_log_user_id ON reminders_log(user_id);
CREATE INDEX idx_reminders_log_due_date ON reminders_log(due_date);
```

### Query Optimization

The process-reminders function:
1. Fetches only active obligations: `eq('is_active', true)`
2. Joins with user and tax type data in single query
3. Limits to next 30 days to reduce dataset
4. Uses indexed columns in WHERE clauses

### Scalability

For large user bases:
- Batch SMS sends in groups of 100
- Implement rate limiting per SMS provider
- Use message queue (Bull, AWS SQS) for async processing
- Partition reminders_log by date (monthly)

## Troubleshooting

### Reminders Not Sending

1. **Check edge function logs**
   ```
   Supabase Dashboard → Functions → process-reminders → Logs
   ```

2. **Verify SMS credentials**
   - Confirm environment variables are set
   - Test with mock provider first
   - Check SMS provider account status

3. **Check database**
   ```sql
   -- Verify obligations exist and are active
   SELECT COUNT(*) FROM obligations WHERE is_active = true;

   -- Check for recent reminders
   SELECT * FROM reminders_log ORDER BY sent_at DESC LIMIT 10;
   ```

4. **Test manually**
   ```bash
   curl -X POST \
     https://your-project.supabase.co/functions/v1/process-reminders \
     -H "Authorization: Bearer YOUR_SERVICE_KEY"
   ```

### Duplicate Reminders

If duplicates appear:
1. Check `reminders_log` for the obligation_id/reminder_type combination
2. Verify cron service isn't running multiple times
3. Check function execution time (should be <60s)

### SMS Not Received

1. Verify phone number format: `+255xxxxxxxxx`
2. Check SMS provider balance/account status
3. Review SMS provider delivery logs
4. Test with a known good phone number
5. Check message length (<160 chars for single SMS)

## Database Schema Reference

### obligations Table
```sql
SELECT * FROM obligations
WHERE user_id = 'user_id'
  AND is_active = true;
```

Fields:
- `id`: UUID primary key
- `user_id`: User reference
- `tax_type_id`: Tax type reference
- `next_due_date`: Calculated deadline
- `last_filed_date`: When user last filed
- `is_active`: Active/inactive status

### reminders_log Table
```sql
SELECT * FROM reminders_log
WHERE user_id = 'user_id'
ORDER BY sent_at DESC;
```

Fields:
- `id`: UUID primary key
- `obligation_id`: Which obligation
- `user_id`: Who it was sent to
- `reminder_type`: '7_days', '3_days', 'due_today'
- `due_date`: The deadline
- `sent_at`: When it was sent
- `sms_status`: 'sent', 'failed', 'pending'
- `sms_message`: Full message content

## Future Enhancements

- WhatsApp API integration
- Email notifications
- Push notifications
- Multiple channels per user
- Custom reminder schedules
- Delivery analytics dashboard
- SMS templates per tax type
- Automatic deadline rolling
