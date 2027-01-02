# QR BUSINESS — Staging Setup

This deployment is a temporary **Development/Staging** site. It is not the production website and must not be used for real customer data or orders.

## Staging URL

Expected GitHub Pages URL:

- Base: `https://mmhdfausanbhy-png.github.io/qr-business-site/`
- Merchant sign-up / login: `https://mmhdfausanbhy-png.github.io/qr-business-site/merchant-auth.html`
- Email confirmation callback (exact redirect URL): `https://mmhdfausanbhy-png.github.io/qr-business-site/merchant-auth.html`

GitHub Pages is not enabled for this repository yet. The first deployment stopped at the configuration step because the repository has no Pages site configured. The staging workflow has now been prepared; it does not merge the PR or deploy Production.

## One-time GitHub setting

Repository owner needs to enable Pages for this repository:

1. Open [QR BUSINESS repository Settings → Pages](https://github.com/mmhdfausanbhy-png/qr-business-site/settings/pages).
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Save if GitHub shows a Save button.

Then open [Actions → QR BUSINESS Staging](https://github.com/mmhdfausanbhy-png/qr-business-site/actions/workflows/staging-pages.yml) and re-run the failed `deploy-staging` job from run `53080663722`, or push a new commit to `feature/growth-platform-prototype`. The workflow will publish only the merchant sign-in/dashboard assets to GitHub Pages.

The staging build uses `noindex,nofollow,noarchive` metadata and a disallow-all `robots.txt`. These discourage search indexing but do **not** make the URL private; anyone who knows the URL can open it. Do not use real customer/store data.

## One-time Supabase Auth setting

After GitHub Pages has deployed, open [Supabase Development → Authentication → URL Configuration](https://supabase.com/dashboard/project/mgotsnnmpuiznrmwsqwv/auth/url-configuration).

Set the Site URL to:

```
https://mmhdfausanbhy-png.github.io/qr-business-site/
```

Add this exact URL under Redirect URLs:

```
https://mmhdfausanbhy-png.github.io/qr-business-site/merchant-auth.html
```

Also verify Authentication → Providers → Email is enabled and **Confirm email** is enabled. Do not add broad wildcards. The project is a Development environment, so this Site URL change is scoped to the Development project only.

## Email test requirements

The test needs an inbox you can open. I do not have an independent mailbox of my own. Do not send any password, OTP, or confirmation token in chat. Provide only the test email address you can access; open the confirmation link in your own inbox. Supabase's hosted default email sender may be restricted to organization-member addresses and low sending limits; if it rejects the test inbox, stop and configure a verified SMTP provider rather than repeatedly requesting emails.

## Test sequence

1. Open the staging sign-up page and register using the test inbox.
2. Before confirming, attempt one sign-in and verify Supabase rejects the unconfirmed account.
3. Open the confirmation email and click the confirmation link yourself.
4. Verify the browser returns to the exact staging callback URL and establishes a session.
5. Sign in and confirm the merchant dashboard loads.
6. Sign out, then open the dashboard URL directly and confirm it redirects to sign-in.
7. Only after these tests pass, repeat browser CRUD tests on a throwaway test store. Delete test data afterwards.

No credentials, passwords, OTPs, service-role keys, or secret keys should be shared in chat.
