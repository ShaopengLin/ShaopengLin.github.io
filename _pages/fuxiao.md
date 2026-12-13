---
layout: page
title: FuXiao
permalink: /fuxiao/
description: Meet our little gray tabby, the kitten who follows your cursor.
nav: true
nav_order: 4
hide_photo_credit: true
photos:
  - file: on-the-scratcher.jpg
    alt: FuXiao looking at the camera with both front paws resting on his cardboard scratcher
    focus: 80%
  - file: paw-over-bed.jpg
    alt: FuXiao asleep with one paw hanging over the edge of his fluffy gray bed
    focus: 92%
  - file: on-the-shelf.jpg
    alt: FuXiao peeking over a blue water bottle on a shelf
    focus: 62%
  - file: belly-up.jpg
    alt: FuXiao sleeping on his back with his paws in the air
    focus: 55%
---

<div class="fuxiao-gallery">
  {% for photo in page.photos %}
    {% assign image = '/assets/img/fuxiao/' | append: photo.file | relative_url %}
    <a href="{{ image }}">
      <img src="{{ image }}" alt="{{ photo.alt }}" style="object-position: center {{ photo.focus }}">
    </a>
  {% endfor %}
</div>
