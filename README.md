# X MATCH

PLAY • COMPETE • WIN

Free tournament platform built with Next.js, TypeScript, Tailwind CSS, Supabase and PostgreSQL.

## Features

- Account signup, login, profile and player dashboard
- New slots every 10 minutes, 10-minute matches, free registration and capacity checks
- In-site two-player Chess and Ludo with server-validated moves and polling
- BGMI, Free Fire and Other Games are played outside X MATCH
- Tournament history, published results, player statistics and leaderboard
- Admin workspace for tournaments, participants, accounts and results

Chess uses automatic queen promotion. Ludo is a two-player variant with four tokens per player. A six, capture or reaching home grants another turn. At the 10-minute deadline, a completed game records its winner. An unfinished game with an initialized session is recorded as a draw. Winner receives 10 points and the other player 5. Draws award 5 each. Admins can revise results after the match.

## Setup — सरल हिंदी

### 1. जरूरी चीजें

Node.js 22 या नया संस्करण और एक Supabase प्रोजेक्ट चाहिए। Supabase में नया प्रोजेक्ट बनाएं।

### 2. पैकेज इंस्टॉल करें

प्रोजेक्ट के फ़ोल्डर में टर्मिनल खोलकर चलाएं।

```bash
npm install
```

### 3. डेटाबेस तैयार करें

Supabase के SQL Editor में ये फ़ाइलें इसी क्रम में चलाएं।

1. `supabase/migrations/001_initial.sql`
2. `supabase/migrations/002_settlement.sql`
3. `supabase/migrations/003_unregister.sql`
4. `supabase/migrations/004_finished_results.sql`
5. `supabase/cron.sql`

अगर पहले दो migrations पहले ही चल चुके हैं, तो उन्हें दोबारा न चलाएं। नई
`003_unregister.sql` migration आगामी मैच से unregister करने के लिए है।
BGMI और Free Fire के tournament details में participant usernames दिखते हैं।
`004_finished_results.sql` जल्दी समाप्त किए गए मैच के results प्रकाशित करने में उपयोग होती है।
पहले से चल चुकी migrations दोबारा न चलाएं।

Cron फ़ाइल के लिए Supabase में Cron / pg_cron उपलब्ध होना चाहिए। यह हर 10 मिनट में स्लॉट बनाती है और ऑनलाइन गेम के परिणाम दर्ज करती है। ऐप के अनुरोध भी स्लॉट और परिणाम अपडेट करते हैं।

### 4. Environment फ़ाइल बनाएं

`.env.example` की कॉपी बनाकर उसका नाम `.env.local` रखें। Supabase प्रोजेक्ट की सेटिंग से URL, anon key और service role key भरें।

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Service role key केवल सर्वर पर रखें। इसे Git या ब्राउज़र में न डालें।

### 5. ऐप चलाएं

```bash
npm run dev
```

ब्राउज़र में http://localhost:3000 खोलें। Supabase Auth की URL settings में Site URL और redirect URL `http://localhost:3000/auth/callback` जोड़ें। Email confirmation चालू होने पर ईमेल में आए लिंक से खाता पुष्टि करें।

### 6. Admin बनाएं

पहले वेबसाइट पर खाता बनाएं। Supabase SQL Editor में उस खिलाड़ी का UUID लगाकर चलाएं।

```sql
update public.profiles set role = 'admin' where id = 'PLAYER_UUID';
```

फिर उस खाते से लॉगिन करें। साइडबार में Admin panel दिखेगा। वहां से टूर्नामेंट, प्रतिभागी और परिणाम संभाल सकते हैं।

### 7. मैच कैसे चलते हैं

हर 10 मिनट पर प्रत्येक गेम का नया स्लॉट शुरू होता है। खिलाड़ी शुरुआत से पहले जुड़ सकते हैं या unregister कर सकते हैं। शुरू होने पर रजिस्ट्रेशन बंद हो जाता है। Chess और Ludo के लिए दो खिलाड़ी चाहिए। BGMI और Free Fire वेबसाइट के बाहर खेले जाते हैं। X MATCH में इन खेलों का room management शामिल नहीं है।

### 8. जांच और डिप्लॉय

```bash
npm test
npm run typecheck
npm run build
npm start
```

Production में वही environment variables सर्वर पर सेट करें। Site URL और Supabase redirect URL को अपने HTTPS डोमेन के अनुसार बदलें। Cron चालू रखें।

## Notes

The database is the source of truth. Without Supabase configuration the interface shows a connection prompt and does not invent tournaments or accounts. The service role is used only by server routes. Database migrations establish row-level policies, while server routes handle account-specific operations. Do not run the initial migration twice on the same database.

The application polls the server for live game updates. For a production launch, provision your Supabase project and verify the signup email flow, scheduled job, simultaneous registrations and two-player matches in that environment. External game outcomes are entered by the organizer.
