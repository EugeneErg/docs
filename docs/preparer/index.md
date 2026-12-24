---
layout: home

hero:
  name: Preparer
  text: SQL queries as typed PHP objects
  tagline: Describe a table once and build queries of its columns, or write SQL and have it parsed into the same objects. One query gives the same answer in PostgreSQL and in MySQL.
  actions:
    - theme: brand
      text: Get started
      link: /preparer/getting-started
    - theme: alt
      text: Why this library?
      link: /preparer/why
    - theme: alt
      text: Comparison
      link: /preparer/comparison

features:
  - title: Columns with types
    details: A text has lower(), a number has plus(). A column that is not there is an error of PHP and of PHPStan, before any database.
  - title: No aliases to write
    details: Name a value wherever it lives. The compiler carries it out of subqueries, groups, unions, and adds LATERAL, HAVING or WITH where they are needed.
  - title: Totals without doubled rows
    details: correlate() attaches the rows of each parent. Their count, sum or last one is a value of the parent, however many of them stand side by side.
  - title: SQL in strings, understood
    details: A string is parsed into the same objects, with a line and a column for a mistake. Objects and strings mix in one query.
  - title: Two databases, one answer
    details: Division, NULLs in an order, RETURNING, FULL JOIN. What a database does otherwise is made up for, and what cannot be is refused, never replaced in silence.
  - title: The whole database
    details: Tables and their changes, indexes, functions, triggers and rights are described by the same objects, and read back from a database.
---
