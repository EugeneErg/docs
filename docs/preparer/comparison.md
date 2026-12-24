---
aside: false
pageClass: comparison-page
---

# Comparison

Three builders that PHP projects take most often without an ORM or under one: Doctrine DBAL, the query builder of Laravel and Cycle Database. The facts were checked **on 24 December 2026** in the source of doctrine/dbal 4.6.0, illuminate/database 13.49.0 and cycle/database 2.24.1.

## Features

| | **Preparer** | [Doctrine DBAL](https://github.com/doctrine/dbal) | [Laravel](https://github.com/illuminate/database) | [Cycle Database](https://github.com/cycle/database) |
|---|---|---|---|---|
| A column is | a typed value | a string | a string | a string |
| A misspelled column of a described table | an error before the query, and in PHPStan | an error of the database | an error of the database | an error of the database |
| Aliases | made by the compiler | by hand | by hand | by hand |
| A value out of a subquery | named where it is used | listed inside, named again | listed inside, named again | listed inside, named again |
| A query as SQL | parsed and checked, for both databases | sent as it is | sent as it is | sent as it is |
| Window functions, `FILTER`, `ROLLUP` | methods | text | text | text |
| `WITH` | made where needed; recursion is an object | `with()` | text | text |
| Insert or update | yes | text | `upsert()` | `onConflict()` |
| `RETURNING` in MySQL | yes, by several queries | the id only | the id only | the id only |
| `MERGE` | yes, in MySQL too | text | no | no |
| Functions | the same answer in both databases | some, as SQL of the platform | text | text |
| `ROUND(2 / 3, 6)` in PostgreSQL and MySQL | 0.666667 and 0.666667 | 0.000000 and 0.666700 | 0.000000 and 0.666700 | 0.000000 and 0.666700 |
| What a database cannot do | refused when compiled | an error of the database | an exception or an error of the database | an exception or an error of the database |
| Functions, triggers, rights of the database | objects | text | text | text |
| Databases | PostgreSQL, MySQL | PostgreSQL, MySQL, MariaDB, SQLite, SQL Server, Oracle, Db2 | PostgreSQL, MySQL, MariaDB, SQLite, SQL Server | PostgreSQL, MySQL, MariaDB, SQLite, SQL Server |
| An ORM on top | no | Doctrine ORM | Eloquent | Cycle ORM |
| PHP | 8.2 | 8.2 | 8.3 | 8.2 |

*Text* means it can be written, as a piece of SQL that the builder passes on unread.

What the others have and this one has not is time: they are used in very many projects, more databases, an ORM, answers to every question. What this one has is that it understands the query it builds.

## When to pick something else

- **An application on Laravel or Symfony with entities:** Eloquent and Doctrine ORM do what no query builder does.
- **More than two databases, or SQLite in tests:** Doctrine DBAL.
- **Queries that are read from files and tuned by hand by a DBA:** PDO, or DBAL's `executeQuery()`.
- **A project that cannot follow a library before its 1.0:** any of the three.
