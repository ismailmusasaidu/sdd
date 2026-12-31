# Danhausa Services mobile app

The Expo app targets both Android and iOS and uses the same Supabase project as the website.

## Run locally

1. Install Node.js and Expo Go on your Android phone or iPhone.
2. From this folder, run `npm install` if dependencies are not installed yet.
3. Confirm `.env` contains `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Use the public anon/publishable key only; never put a service-role key in a mobile app.
4. Run `npm start` and scan the QR code with Expo Go.

The app provides registration for individuals/customers, businesses, agents, and service professionals, with role-specific fields matching the website. New business, agent, and professional registrations follow the website's pending admin-review flow. Customer accounts can browse active services, submit one or multiple services as a single batched request with per-service descriptions and dates, open full request details, cancel eligible requests, message support per booking, use direct support messaging, view booking history, and update their profile. Requests and both message threads use the existing Supabase tables and row-level security policies.

To produce store builds later, configure an Expo EAS project and the Apple/Google developer accounts for the company.
