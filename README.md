# KodiKomply - Tanzania Tax Compliance Reminder System

A production-ready mobile application that helps individuals, SMEs, and accountants in Tanzania avoid TRA penalties by automatically tracking tax deadlines and sending SMS reminders.

## Features

### Core Features
- **User Management**: Support for Individual, Business, and Accountant user types
- **Tax Tracking**: Automatic tracking of VAT, PAYE, and Annual Income Tax deadlines
- **Smart Reminders**: SMS notifications 7 days, 3 days, and on due date
- **Dashboard**: Color-coded deadline visualization (Green: >7 days, Orange: 3-7 days, Red: due/overdue)
- **Admin Panel**: Manage tax types, view users, and monitor SMS logs
- **Reminder History**: Complete audit trail of all sent reminders

### Tax Types (Pre-configured)
- **VAT**: Monthly, due on 20th
- **PAYE**: Monthly, due on 7th
- **Annual Income Tax Return**: Yearly, due 30 June

## Architecture

### Tech Stack
- **Frontend**: React Native with Expo Router (iOS/Android/Web)
- **Backend**: Supabase (PostgreSQL, Auth, Edge Functions)
- **SMS Provider**: Abstracted (supports Beem, NextSMS, Africa's Talking)
- **Scheduling**: Supabase Edge Functions with cron trigger

### Database Schema
```
user_profiles - User account information
tax_types - Predefined tax types with rules
obligations - User's tax filing obligations
reminders_log - Complete history of sent reminders
```

### Key Services
- **process-reminders**: Daily edge function that identifies due reminders
- **send-sms**: Abstract SMS sending with multiple provider support

## Setup Instructions

### Prerequisites
- Node.js 18+ and npm
- Expo CLI: `npm install -g expo-cli`
- Supabase account with a project

### Installation

1. **Clone and install dependencies**
   ```bash
   npm install
   ```

2. **Configure Supabase**
   - Copy `.env.example` to `.env`
   - Add your Supabase URL and anon key:
     ```
     EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
     EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
     ```

3. **Deploy Edge Functions**
   The edge functions are pre-configured and deployed to your Supabase project.

4. **Set Up SMS Provider** (Optional)
   Configure one of the supported providers by setting environment variables in Supabase:
   - **Beem**: `BEEM_API_KEY`, `BEEM_API_SECRET`, `BEEM_SENDER_ID`
   - **NextSMS**: `NEXTSMS_API_KEY`, `NEXTSMS_SENDER_ID`
   - **Africa's Talking**: `AFRICAS_TALKING_API_KEY`, `AFRICAS_TALKING_USERNAME`, `AFRICAS_TALKING_SENDER_ID`

   Default: Mock SMS (logs to console)

5. **Create Admin User**
   Register a user and manually set `is_admin = true` in the `user_profiles` table via Supabase dashboard.

### Development

Start the development server:
```bash
npm run dev
```

### Build for Production

Web build:
```bash
npm run build:web
```

## Deployment

### Web Deployment
1. Build the project: `npm run build:web`
2. Deploy the `dist` folder to your hosting (Vercel, Netlify, etc.)

### Mobile Deployment
1. Install EAS CLI: `npm install -g eas-cli`
2. Configure `app.json` with your project details
3. Build with EAS: `eas build --platform ios` or `eas build --platform android`
4. Submit to App Store or Google Play

## Reminder System

### How It Works

The reminder system runs daily at 8 AM (configurable) and performs these steps:

1. **Fetch all active obligations** from the database
2. **Calculate days until deadline** for each obligation
3. **Identify reminders needed**:
   - 7 days before: Send "7-day warning"
   - 3 days before: Send "urgent reminder"
   - Due date (0 days): Send "final notice"
4. **Check for duplicates**: Prevents sending the same reminder twice
5. **Queue SMS messages**: Abstracted SMS provider sends via configured channel
6. **Log reminder**: Records sent/failed status in `reminders_log`

### Manual Trigger

Trigger reminders manually via edge function:
```bash
curl -X POST https://your-project.supabase.co/functions/v1/process-reminders \
  -H "Authorization: Bearer your_service_key"
```

## API Endpoints

### Edge Functions

- `POST /process-reminders` - Process daily reminders (called by cron)
- `POST /send-sms` - Send SMS via configured provider

## SMS Provider Integration

The system abstracts SMS sending through the `send-sms` edge function. Configure your preferred provider:

### Switching Providers

Set `SMS_PROVIDER` environment variable in Supabase:
- `mock` - Console logging (default)
- `beem` - Beem Africa API
- `nextsms` - NextSMS (Tanzania)
- `africas_talking` - Africa's Talking

Each provider has its own credentials stored securely in Supabase environment variables.

## Security Considerations

- **Authentication**: Supabase JWT-based auth
- **Row Level Security**: All tables have RLS enabled with strict policies
- **Data Privacy**: User data is isolated per user
- **SMS Privacy**: Phone numbers encrypted in transit
- **Admin Access**: Only marked admins can access admin panel

## File Structure

```
app/
├── _layout.tsx              # Root layout with auth
├── index.tsx                # Auth redirect
├── login.tsx                # Login screen
├── register.tsx             # Registration screen
└── (tabs)/
    ├── _layout.tsx          # Tab navigation
    ├── index.tsx            # Dashboard
    ├── obligations.tsx      # Tax obligations management
    ├── reminders.tsx        # Reminder history
    └── settings.tsx         # User profile & admin panel

lib/
├── supabase.ts              # Supabase client setup

contexts/
├── AuthContext.tsx          # Authentication context

types/
├── database.ts              # TypeScript types from schema
├── env.d.ts                 # Environment variables

utils/
├── dateUtils.ts             # Date calculation helpers

supabase/
└── functions/
    ├── process-reminders/   # Daily reminder processor
    └── send-sms/            # SMS sending abstraction
```

## Testing

### Test SMS Delivery

1. Add a test user with your phone number
2. Add test obligations with dates 7, 3, and 0 days from now
3. Manually trigger the reminder function
4. Check the Reminders tab for delivery status

### Test Admin Panel

1. Set a user as admin: `UPDATE user_profiles SET is_admin = true WHERE id = 'user_id'`
2. Login as that user
3. Access admin panel in Settings

## Troubleshooting

### Reminders Not Sending

1. Check Supabase function logs
2. Verify SMS provider credentials are set
3. Ensure user phone numbers are in correct format
4. Check reminder history for failed status

### Login Issues

1. Verify Supabase URL and anon key in `.env`
2. Check browser console for auth errors
3. Ensure user profile was created during registration

### App Won't Build

1. Clear node_modules: `rm -rf node_modules && npm install`
2. Clear cache: `expo prebuild --clean`
3. Check TypeScript errors: `npm run typecheck`

## Production Checklist

- [ ] Set up SMS provider credentials
- [ ] Configure reminder schedule (cron timing)
- [ ] Create admin user
- [ ] Add preloaded tax types to database
- [ ] Test end-to-end SMS delivery
- [ ] Set up monitoring/alerts
- [ ] Enable HTTPS for all domains
- [ ] Configure backups
- [ ] Document SMS provider API limits
- [ ] Set rate limits on edge functions

## Future Enhancements

- WhatsApp notifications
- Email reminders
- Multiple obligation frequencies (quarterly, etc.)
- Payment integration
- Filing status tracking
- Penalty calculation
- Multi-language support
- SMS delivery analytics
- Bulk user import

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review Supabase logs
3. Check mobile app console logs (Expo)

## License

Proprietary - KodiKomply Ltd

---

**Version**: 1.0.0
**Last Updated**: 2024
