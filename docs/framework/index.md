---
layout: home

hero:
  name: Framework
  text: A PHP framework assembled from independent libraries
  tagline: 'Modules that say what they take and what they give, and a check that sees the whole application before the first request. Every part of it is a library that works without it.'
  actions:
    - theme: brand
      text: Get started
      link: /framework/getting-started
    - theme: alt
      text: Why this library?
      link: /framework/why
    - theme: alt
      text: Comparison
      link: /framework/comparison

features:
  - title: One file is the application
    details: app.php lists the modules. The site, the console, the workers and the tests take the same one.
  - title: Checked as a whole
    details: php console check finds a missing binding, a closed service, two routes for one address. It needs no database and no settings.
  - title: Modules with borders
    details: A module takes from another only what that one shares. The rest is not seen, and the check tells who has crossed the line.
  - title: The front takes the data itself
    details: Reads and commands go through sync, so there is no address for every screen, and what the user does offline is not lost.
  - title: One transaction for all
    details: The data, the job of the background and the change the front will hear of are written together, or not at all.
  - title: Nothing to outgrow
    details: The framework only joins the libraries. A ready module that does not suit you is left out, and yours stands there.
---
