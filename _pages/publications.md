---
layout: page
permalink: /publications/
title: Publications
description:
nav: true
nav_order: 2
---

{% include bib_search.liquid %}

<div class="publications">
  <section>
    <h2 class="publication-type">Preprints</h2>
    {% bibliography -f preprints %}
  </section>
  <section>
    <h2 class="publication-type">Conferences</h2>
    {% bibliography -f papers %}
  </section>
  <section>
    <h2 class="publication-type">Workshops</h2>
    {% bibliography -f workshops %}
  </section>
  <p class="no-results" role="status">No matching publications.</p>
</div>
