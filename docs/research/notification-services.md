# Third-party notification services for Cadence's Notification inbox

Research for issue #2 (part of map #1). Researched 2026-12-16 against vendor docs and pricing pages. Prices and limits change, so check them again before signing up.

**Question:** Which hosted notification service should deliver Cadence's persistent in-app Notification inbox (bell, unread count and a list that keeps items until they are seen)? Should email move off Postmark as part of the change?

**Out of scope:** preferences, push, SMS and digests.

## Recommendation

**Use Knock for the in-app Notification inbox. Keep Postmark for email.**

Why Knock:

1. **Retention fits "kept until seen".** Knock keeps feed messages for an unlimited time on every plan, including Free. Novu's Free inbox drops items after 30 days, and Paid plans keep them for 90 days. [Knock pricing][knock-pricing], [Novu pricing][novu-pricing]
2. **Its free plan covers development and launch.** Free includes 10,000 messages a month, unlimited environments and unlimited feeds per recipient. Knock does not hard-cap sends: if you go over, it contacts you to set up billing. [Knock pricing][knock-pricing]
3. **One React package covers both UI styles.** `@knocklabs/react` ships ready-made components (`NotificationFeedPopover`, `NotificationIconButton` with the unread or unseen count, `NotificationFeed`). The same package has headless hooks (`useKnockClient`, `useNotifications`, `useNotificationStore`), so we can build the inbox with shadcn and Tailwind. [Knock React overview][knock-react], [Knock headless feed][knock-headless]
4. **Live updates come built in.** A managed websocket pushes new feed messages to the browser. The feed API returns unread, read and seen counts and supports seen, read and archived states. [Knock feeds overview][knock-feeds]
5. **Browser auth is standard and simple.** "Enhanced security mode" requires an RS256 JWT for each user, signed on our server with `signUserToken` from `@knocklabs/node`. React receives it through the `userToken` prop, and an `onUserTokenExpiring` callback handles refresh. Knock says production should enable it. Development can keep it off. [Knock security][knock-security]

**Runner-up: Novu.** It has the best local-development story: it is open source, can be self-hosted with Docker, and has a keyless mode to try the Inbox. It also has good hooks (`useNotifications`, `useCounts`) and a cheaper first paid tier ($30 a month). It came second because the Free plan keeps inbox items for only 30 days, allows only 5 workflows, and keeps the activity feed for 24 hours. [Novu pricing][novu-pricing], [Novu self-hosting][novu-docker]

## Comparison

| Criterion | Knock | Novu | Courier | MagicBell | SuprSend |
|---|---|---|---|---|---|
| **Ready-made React inbox** | `@knocklabs/react`: `NotificationFeedPopover`, `NotificationIconButton` (unread or unseen badge), `NotificationFeed` [^k1] | `@novu/react` `<Inbox />`, made of Bell, Notifications and Preferences parts [^n1] | `@trycourier/courier-react` v9: `<CourierInbox />` [^c1] | `@magicbell/react`: `FloatingInbox`, `InboxButton`, `Inbox` [^m1] | `@suprsend/react` drop-in inbox (the old `@suprsend/react-inbox` is no longer supported) [^s1] |
| **Headless / hooks** | Yes, in the same package: `useKnockClient`, `useNotifications`, `useNotificationStore` [^k2] | Yes: `useNotifications`, `useCounts`, `useNovu` under `NovuProvider` [^n2] | Yes: the `useCourier()` hook exposes the data the components use [^c2] | Weak: the current docs show only render-override props (`ItemComponent`, `ButtonComponent`). The older `@magicbell/react-headless` package exists. [^m1] | Yes: `useFeedClient`, `useFeedData`, `useFeed` [^s2] |
| **Node/TS server SDK** | `@knocklabs/node`: `workflows.trigger(key, { recipients, data })`, up to 1,000 recipients per call [^k3] | Server SDK (`new Novu({ secretKey })`) [^n3] | `@trycourier/courier` v7+ [^c3] | JS client (browser and Node) [^m2] | Server SDKs, plus the JS SDK in the browser [^s3] |
| **Free plan** | 10k messages a month, unlimited environments, unlimited feed retention, no hard cap. Starter is $250 a month for 50k, then $0.005 per message. [^kp] | 10k workflow runs a month, 5 workflows, 2 environments, 30-day inbox retention. Pro is $30 a month for 30k, then $1.20 per 1k. [^np] | 10k sends a month on Developer. Business is $0.005 per send from the first send. [^cp] | 1k deliveries a month, 1 project. Startup is $249 a month for 50k. [^mp] | 10k notifications a month, with SuprSend branding on the inbox. Essentials is $100 a month for 50k. [^sp] |
| **Live updates** | Managed websocket [^k4] | Websocket events (`notifications.notification_received`), and the hooks refetch automatically [^n2] | Real-time sync across devices (`listenForUpdates`) [^c1][^c2] | WebSockets ("no polling") [^m3] | Feed socket that closes after the tab has been hidden for 1 minute and reconnects when it is visible [^s2] |
| **User identity and inbox auth** | User ID set by us. A signed RS256 JWT is required in production ("enhanced security mode") and minted with `signUserToken`. [^k5] | `subscriberId` set by us. The backend mints a subscriber token (`novu.subscribers.tokens.create`) served from a `tokenEndpoint`. HMAC `subscriberHash` is deprecated. [^n3] | Backend calls `auth.issueToken` with scopes `user_id:… inbox:read:messages inbox:write:events`. Tokens never expire unless `expires_in` is set, and the SDK does not refresh them. [^c3] | HS256 user JWT signed with the project secret (`user_external_id`, `api_key`) [^m4] | `distinctId` set by us. ES256 JWT (`entity_type`, `entity_id`) with `refreshUserToken` for refresh. Tokens are not checked in Sandbox. [^s3] |
| **Email channel** | Routes through your provider. Postmark is supported (API key and From address per environment, with a "sandbox mode" toggle). Each email counts as a billed message. [^k6][^kp] | Postmark integration. Demo email provider limited to 300 a month, only to your own address, cloud only. [^n4][^n5] | Sends through your Postmark ("Keep Postmark as your email provider") [^c4] | Through providers. Each channel delivery counts as a separate delivery. [^mp] | Through vendors. Counts as a notification. [^sp] |
| **Local dev and tests** | No keyless mode. Use a development environment with enhanced security off. The CLI and Management API sync resources between environments. [^k5][^k7] | Best: keyless Inbox demo (24-hour data), Docker self-host (community edition), 2 cloud environments [^n6][^novu-docker] | Test and Production environments per workspace. The Test email provider only delivers to your own address. Mock keys (no provider call) require Enterprise. [^c5] | 1 project on Free, so there is no dev/prod split [^mp] | One-month Sandbox. Token checks are off there, so bad tokens show up only in production. [^sp][^s3] |

### Why not the others

- **Courier:** The free limits match Knock, but paid billing starts at the first send ($0.005 each). Its JWTs never expire by default, and the SDK leaves refresh to us. Mock keys for keyless testing require Enterprise. [Courier pricing][courier-pricing], [Courier auth][courier-auth]
- **MagicBell:** It has the smallest free plan (1k deliveries), a single project (no separate development environment) and thin headless documentation. [MagicBell pricing][magicbell-pricing]
- **SuprSend:** The free plan is fine, but the Free inbox shows SuprSend branding. The Sandbox skips token checks, so auth bugs would show up only in production. [SuprSend pricing][suprsend-pricing], [SuprSend auth][suprsend-auth]
- **Novu:** See the runner-up note above. Pick Novu instead if self-hosting or the $30 tier becomes more important than permanent retention.

## Email: keep Postmark

**Recommendation: keep Postmark and `mailer.server.ts` as they are. Do not route email through Knock now.**

- **No vendor replaces the email provider.** All five send through an email provider you connect. Knock, Courier and Novu list Postmark itself as that provider. Consolidating would mean adding a layer *on top of* Postmark, so we would still pay Postmark. [Knock Postmark][knock-postmark], [Courier Postmark][courier-postmark], [Novu Postmark][novu-postmark]
- **It would double Knock usage.** Knock bills one message per user per channel, so an event that sends an in-app message and an email uses 2 of the 10k free messages. Above Starter's allowance, each email costs $0.005 in Knock fees on top of Postmark ($15 a month for 10k emails on Basic). [Knock pricing][knock-pricing], [Postmark pricing][postmark-pricing]
- **We'd lose the `.outbox/` fallback for no gain now.** Email already works offline through `.outbox/`. Routing it through Knock would make email depend on a Knock key and network in dev.
- **Revisit later.** Move email into Knock only if preferences or digests come into scope (both are out of scope now). That's when one workflow choosing between in-app and email starts to pay off.

## Implications for the build (input for later tickets)

- **Dev without a key:** Wrap Knock behind one server module, just as the mailer wraps Postmark. With no `KNOCK_API_KEY`, the module writes Notifications to a local fallback (or no-ops) so dev and tests run offline. The client inbox should render an empty or "not configured" state rather than crash.
- **Two Knock environments:** Use development (enhanced security off, for speed) and production (enhanced security **on**). Store the signing key as `KNOCK_SIGNING_KEY`, which the SDK reads by default. [Knock security][knock-security]
- **User IDs:** Use Cadence user IDs as Knock user IDs, so Students, Instructors, Platform Admins and Team Admins all share one recipient space.
- **Token expiry:** Match the signed user token's expiry to our session's, or refresh it with `onUserTokenExpiring`. [Knock security][knock-security]

## Sources

[^k1]: https://docs.knock.app/in-app-ui/react/overview
[^k2]: https://docs.knock.app/in-app-ui/react/headless/feed
[^k3]: https://docs.knock.app/send-notifications/triggering-workflows/api and https://docs.knock.app/api-reference/workflows/trigger
[^k4]: https://docs.knock.app/in-app-ui/feeds/overview
[^k5]: https://docs.knock.app/in-app-ui/security-and-authentication
[^k6]: https://docs.knock.app/integrations/email/postmark
[^k7]: https://docs.knock.app/concepts/environments
[^kp]: https://knock.app/pricing
[^n1]: https://docs.novu.co/platform/inbox/overview
[^n2]: https://docs.novu.co/platform/inbox/headless-mode
[^n3]: https://docs.novu.co/platform/inbox/prepare-for-production
[^n4]: https://docs.novu.co/platform/integrations/email/postmark
[^n5]: https://docs.novu.co/platform/integrations/demo-integration
[^n6]: https://docs.novu.co/platform/inbox/setup-inbox
[^novu-docker]: https://docs.novu.co/community/self-hosting-novu/deploy-with-docker
[^np]: https://novu.co/pricing
[^c1]: https://www.courier.com/docs/platform/inbox/inbox-overview
[^c2]: https://www.courier.com/docs/in-app/build-a-custom-inbox
[^c3]: https://www.courier.com/docs/platform/inbox/authentication
[^c4]: https://www.courier.com/docs/external-integrations/email/postmark
[^c5]: https://courier.com/docs/platform/workspaces/environments-api-keys
[^cp]: https://www.courier.com/pricing
[^m1]: https://www.magicbell.com/docs/libraries/magicbell-react
[^m2]: https://www.magicbell.com/docs
[^m3]: https://www.magicbell.com/inbox
[^m4]: https://www.magicbell.com/docs/api/authentication/user
[^mp]: https://www.magicbell.com/pricing
[^s1]: https://docs.suprsend.com/docs/inbox-react
[^s2]: https://docs.suprsend.com/docs/react-sdk-headless-feed
[^s3]: https://docs.suprsend.com/docs/client-authentication
[^sp]: https://www.suprsend.com/pricing

[knock-pricing]: https://knock.app/pricing
[knock-react]: https://docs.knock.app/in-app-ui/react/overview
[knock-headless]: https://docs.knock.app/in-app-ui/react/headless/feed
[knock-feeds]: https://docs.knock.app/in-app-ui/feeds/overview
[knock-security]: https://docs.knock.app/in-app-ui/security-and-authentication
[knock-postmark]: https://docs.knock.app/integrations/email/postmark
[novu-pricing]: https://novu.co/pricing
[novu-docker]: https://docs.novu.co/community/self-hosting-novu/deploy-with-docker
[novu-postmark]: https://docs.novu.co/platform/integrations/email/postmark
[courier-pricing]: https://www.courier.com/pricing
[courier-auth]: https://www.courier.com/docs/platform/inbox/authentication
[courier-postmark]: https://www.courier.com/docs/external-integrations/email/postmark
[magicbell-pricing]: https://www.magicbell.com/pricing
[suprsend-pricing]: https://www.suprsend.com/pricing
[suprsend-auth]: https://docs.suprsend.com/docs/client-authentication
[postmark-pricing]: https://postmarkapp.com/pricing
