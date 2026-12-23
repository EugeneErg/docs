---
aside: false
pageClass: comparison-page
---

# Comparison

Libraries for sign-in that work without a framework do different halves of the job. delight-im/auth is a whole system of users with passwords; hybridauth and league/oauth2-client talk to OAuth providers. The facts were checked **on 23 December 2026** in the source of delight-im/auth 9.0.0, hybridauth 3.13.0 and league/oauth2-client 2.10.0.

## Features

| | **This library** | [delight-im/auth](https://github.com/delight-im/PHP-Auth) | [hybridauth](https://github.com/hybridauth/hybridauth) | [league/oauth2-client](https://github.com/thephpleague/oauth2-client) |
|---|---|---|---|---|
| Sign-in by a password | yes | yes | no | no |
| A code by email or SMS | as a way to sign in | as a second factor, and TOTP | no | no |
| OAuth | the flow; providers are adapters you write | no | yes, with many providers built in | yes, providers are separate packages |
| Telegram | a message to your bot | no | yes, Telegram's own sign-in | no |
| PKCE | always | — | in the Telegram provider; not in the common OAuth 2.0 adapter | when the provider's class turns it on |
| `state` | made and checked | — | made with `str_shuffle()` and checked | made; you check it |
| Several ways for one user | yes, `Identities` | no | you keep the links | you keep the links |
| An unknown email and a wrong password | one error | different exceptions; you join them | — | — |
| Users, sessions, roles | yours | included | yours | yours |
| Database | your repositories | tables for MySQL, PostgreSQL, SQLite | none | none |
| Runtime dependencies | `psr/clock` | four packages of the same author | none | Guzzle |
| PHP | 8.3 | 5.6 | 5.4 | 8.2 |

What this library adds is one end for every way to sign in, and limits and single use that are part of the contract of its repositories. What it lacks is providers: it has the flow of OAuth, and no ready adapter for Google or GitHub.

## When to pick something else

- **You want sign-in by a password working today, with tables:** delight-im/auth has registration, confirmation of emails, reset of passwords, "remember me", roles and a second factor.
- **You want many social networks at once:** hybridauth has them ready.
- **You need an access token to call an API of a provider,** not only to know who the person is: league/oauth2-client. It can also do the exchange inside an adapter for this library.
- **You are inside Laravel or Symfony** and need nothing they lack: use what they have.
