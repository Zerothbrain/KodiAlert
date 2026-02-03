# Deployment Guide - KodiKomply

## Pre-Deployment Checklist

### 1. Supabase Setup
- [ ] Create a Supabase project
- [ ] Get your `SUPABASE_URL` and `SUPABASE_ANON_KEY`
- [ ] Add these to `.env` file
- [ ] Verify database migrations have run (check in Supabase dashboard)
- [ ] Edge functions are deployed: `process-reminders` and `send-sms`

### 2. SMS Provider Configuration
- [ ] Choose SMS provider (Beem, NextSMS, Africa's Talking, or Mock)
- [ ] Get API credentials from your chosen provider
- [ ] Set environment variables in Supabase:
  - For **Beem**: `BEEM_API_KEY`, `BEEM_API_SECRET`, `BEEM_SENDER_ID`
  - For **NextSMS**: `NEXTSMS_API_KEY`, `NEXTSMS_SENDER_ID`
  - For **Africa's Talking**: `AFRICAS_TALKING_API_KEY`, `AFRICAS_TALKING_USERNAME`, `AFRICAS_TALKING_SENDER_ID`

### 3. Admin User Setup
- [ ] Register first user via app
- [ ] Open Supabase dashboard
- [ ] Go to SQL Editor
- [ ] Run: `UPDATE user_profiles SET is_admin = true WHERE email = 'your@email.com'`
- [ ] Login again to access admin panel

### 4. Test Basic Functionality
- [ ] Create 2-3 test users
- [ ] Add tax obligations with different due dates
- [ ] Verify reminders appear in history
- [ ] Test SMS sending with mock provider first

## Web Deployment (Vercel Recommended)

### 1. Build for Production
```bash
npm run build:web
```

### 2. Deploy to Vercel
```bash
npm install -g vercel
vercel
```

### 3. Configure Environment Variables in Vercel
- Go to Project Settings → Environment Variables
- Add:
  ```
  EXPO_PUBLIC_SUPABASE_URL=your_url
  EXPO_PUBLIC_SUPABASE_ANON_KEY=your_key
  ```

### 4. Alternative: Netlify Deployment
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
netlify deploy
```

## Mobile Deployment

### iOS (App Store)

1. Install EAS CLI:
```bash
npm install -g eas-cli
eas login
```

2. Configure app.json with your bundle ID

3. Build for iOS:
```bash
eas build --platform ios
```

4. Submit to App Store

### Android (Google Play)

1. Build for Android:
```bash
eas build --platform android
```

2. Sign the APK with your keystore

3. Submit to Google Play Console

## Cron Job Setup for Daily Reminders

### Option A: External Cron Service (EasyCron)

1. Go to https://www.easycron.com
2. Create new cron job:
   - URL: `https://your-domain.com/functions/v1/process-reminders`
   - Method: POST
   - HTTP Authentication: Use `SUPABASE_SERVICE_KEY` in header
   - Schedule: `0 8 * * *` (8 AM UTC every day)

### Option B: GitHub Actions

Create `.github/workflows/daily-reminders.yml`:

```yaml
name: Process Daily Tax Reminders

on:
  schedule:
    - cron: '0 8 * * *'

jobs:
  reminders:
    runs-on: ubuntu-latest
    steps:
      - name: Send tax reminders
        run: |
          curl -X POST \
            https://YOUR_SUPABASE_URL/functions/v1/process-reminders \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_SERVICE_KEY }}"
```

### Option C: AWS EventBridge

1. Create Lambda function that calls the edge function
2. Create EventBridge rule to trigger daily at 8 AM UTC

## Monitoring & Maintenance

### Check SMS Delivery Status
```sql
SELECT
  r.id,
  r.sms_status,
  r.sent_at,
  p.full_name,
  t.name as tax_type
FROM reminders_log r
JOIN user_profiles p ON r.user_id = p.id
JOIN obligations o ON r.obligation_id = o.id
JOIN tax_types t ON o.tax_type_id = t.id
WHERE DATE(r.sent_at) = CURRENT_DATE
ORDER BY r.sent_at DESC;
```

### Monitor Edge Function Performance
- Go to Supabase Dashboard → Functions
- Check logs for `process-reminders` and `send-sms`
- Monitor execution times and error rates

### Database Backups
- Supabase automatically backs up daily
- Keep backups for minimum 30 days
- Test restore procedure monthly

## Security Checklist

- [ ] Enable RLS policies (already done in schema)
- [ ] Rotate API keys quarterly
- [ ] Use HTTPS for all connections
- [ ] Enable CORS restrictions
- [ ] Implement rate limiting on edge functions
- [ ] Monitor failed login attempts
- [ ] Disable unneeded user types in registration (if required)
- [ ] Regular security audits

## Performance Optimization

### Database
- Indexes are pre-created
- Connection pooling enabled in Supabase
- Query optimization in edge functions

### Application
- Code splitting enabled (Expo)
- Image optimization
- Bundle size monitoring

### Caching
- Browser caching enabled
- Static file caching via CDN
- Database query caching

## Troubleshooting Deployment

### Build Fails
1. Clear node_modules: `rm -rf node_modules && npm install`
2. Check TypeScript: `npm run typecheck`
3. Rebuild: `npm run build:web`

### Reminders Not Sending
1. Check edge function logs
2. Verify SMS provider credentials
3. Test with mock provider
4. Check database for obligations

### Login Issues
1. Verify Supabase URL and keys
2. Check browser console for auth errors
3. Verify user_profiles table has data

### Slow Performance
1. Check database indexes
2. Monitor edge function execution time
3. Analyze bundle size
4. Check API response times

## Support & Documentation

- **Supabase Docs**: https://supabase.com/docs
- **Expo Docs**: https://docs.expo.dev
- **React Native Docs**: https://reactnative.dev

## Post-Launch

### Day 1-7
- Monitor system closely
- Check SMS delivery rates
- Gather user feedback
- Monitor error logs

### Week 2-4
- Optimize based on usage patterns
- Fine-tune SMS timing
- Plan feature additions
- Scale if needed

### Month 1+
- Regular backups
- Security audits
- Performance monitoring
- User support
