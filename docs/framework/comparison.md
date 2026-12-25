---
aside: false
pageClass: comparison-page
---

# Comparison

Laravel and Symfony are what most applications in PHP are written on, Spiral is the nearest in spirit among the full ones, and Slim is the usual start for those who join libraries by hand. The facts were checked **on 25 December 2026** in the source of laravel/framework 13.49.0, symfony/framework-bundle 8.2.2 with its security, messenger and scheduler, spiral/framework 3.19.0 and slim/slim 4.16.3.

## Features

| | **This framework** | [Laravel](https://laravel.com/) | [Symfony](https://symfony.com/) | [Spiral](https://spiral.dev/) | [Slim](https://www.slimframework.com/) |
|---|---|---|---|---|---|
| Stable | no, before 1.0 | yes | yes | yes | yes |
| How an application is put together | modules named in one file | service providers, packages found by themselves | bundles, services found in folders | bootloaders named in the kernel | by you |
| A check of the whole wiring | `check`, without settings and a database | no command | when the container is compiled, and `lint:container` | no command | — |
| A service hidden from other modules | yes, unless it is shared | no | hidden from `get()`, not from other services | no | — |
| Static access to services | no | facades and helpers | no | no | no |
| An address with nobody named to open it | cannot be written | open | open, unless a rule of `access_control` matches it | open | open |
| Data for the front | [sync](/standards/sync/): chosen by the front, kept up to date, works offline | your controllers | your controllers | your controllers | your handlers |
| Database | [Preparer](/preparer/): queries as objects, no ORM | Eloquent | Doctrine, a separate package | Cycle ORM, a separate package | — |
| Jobs of the background | in your database | database, Redis, SQS, Beanstalkd and others | Messenger: Doctrine, Redis, AMQP and others in packages | by a separate package | — |
| A schedule | attributes of the jobs | yes | Scheduler | a separate package | — |
| Signing in | codes, OAuth, bots, passwords by [Auths](/auths/) | sessions and passwords; the rest in packages | sessions, passwords, tokens, links and more | sessions and tokens | — |
| Templates, mail, cache, files | no | yes | yes, by components | yes | — |
| PHP | 8.3 | 8.3 | 8.4.1 | 8.2 | 7.4 |

What this one adds is borders between the modules, a check that needs nothing to run, and a front that takes its data without an address for every screen. What it lacks is everything in the row of templates and mail, years of use, and people who know it.

## When to pick something else

- **Laravel** when you want to begin quickly, with a ready package for nearly anything and people who know it.
- **Symfony** when the application will live long and must stand on something stable: it has the same care for explicit wiring, and releases supported for years.
- **Spiral** when long-lived processes with RoadRunner are the reason you choose.
- **Slim** for a small service with a few addresses, or to join the libraries by yourself.
