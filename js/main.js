/* The McLaughlin Building — interactions (round 2)
   Nav state, full-screen menu, scroll reveals, parallax, building tab band,
   edge-to-edge carousel with N | Total counter, lightbox, mailto form. */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function slice(list) { return Array.prototype.slice.call(list); }

  /* ---------------------------------------------------------------------
     Header: hairline shadow after scroll
     --------------------------------------------------------------------- */
  var header = document.getElementById('siteHeader');

  function onScrollHeader() {
    header.classList.toggle('scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------------------------------------------------------------------
     Full-screen menu
     --------------------------------------------------------------------- */
  var navToggle = document.getElementById('navToggle');
  var siteNav = document.getElementById('siteNav');

  function setMenu(open) {
    document.body.classList.toggle('nav-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
  }
  navToggle.addEventListener('click', function () {
    setMenu(!document.body.classList.contains('nav-open'));
  });
  siteNav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('nav-open')) setMenu(false);
  });

  /* ---------------------------------------------------------------------
     Reveal on scroll (staggered within each parent)
     --------------------------------------------------------------------- */
  var revealEls = slice(document.querySelectorAll('[data-reveal]'));

  revealEls.forEach(function (el) {
    var siblings = slice(el.parentElement.children)
      .filter(function (c) { return c.hasAttribute('data-reveal'); });
    var i = siblings.indexOf(el);
    el.style.setProperty('--reveal-delay', (i * 90) + 'ms');
  });

  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
  }

  /* ---------------------------------------------------------------------
     Gentle parallax on full-bleed backgrounds
     --------------------------------------------------------------------- */
  var parallaxEls = slice(document.querySelectorAll('[data-parallax]'));
  var ticking = false;

  function applyParallax() {
    ticking = false;
    if (reduceMotion) return;
    var vh = window.innerHeight;
    parallaxEls.forEach(function (el) {
      var host = el.parentElement.getBoundingClientRect();
      if (host.bottom < -200 || host.top > vh + 200) return;
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0.15;
      var offset = (host.top + host.height / 2 - vh / 2) * -speed;
      el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
    });
  }
  function requestParallax() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(applyParallax);
    }
  }
  window.addEventListener('scroll', requestParallax, { passive: true });
  window.addEventListener('resize', requestParallax);
  applyParallax();

  /* ---------------------------------------------------------------------
     "The Building" tab band — label row, crossfading copy + backdrop
     --------------------------------------------------------------------- */
  var bandTabs = slice(document.querySelectorAll('.band-tab'));
  var bandPanels = slice(document.querySelectorAll('.band-panel'));
  var bandLayers = slice(document.querySelectorAll('.band-layer'));

  function selectBandTab(i) {
    bandTabs.forEach(function (tab, j) {
      var on = i === j;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    bandPanels.forEach(function (panel) {
      var on = panel.getAttribute('data-panel') === String(i);
      panel.classList.toggle('is-active', on);
      if (on) { panel.removeAttribute('aria-hidden'); } else { panel.setAttribute('aria-hidden', 'true'); }
    });
    bandLayers.forEach(function (layer) {
      layer.classList.toggle('is-active', layer.getAttribute('data-layer') === String(i));
    });
  }

  bandTabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectBandTab(i); });
    tab.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var next = (i + (e.key === 'ArrowRight' ? 1 : bandTabs.length - 1)) % bandTabs.length;
      selectBandTab(next);
      bandTabs[next].focus();
    });
  });

  /* ---------------------------------------------------------------------
     Gallery carousel — edge-to-edge strip, diamond arrows, N | Total
     --------------------------------------------------------------------- */
  var track = document.getElementById('carouselTrack');

  if (track) {
    var tiles = slice(track.children);
    var prevBtn = document.getElementById('carPrev');
    var nextBtn = document.getElementById('carNext');
    var nowEl = document.getElementById('carNow');
    var totalEl = document.getElementById('carTotal');
    var carIndex = 0;

    function carGap() {
      return parseFloat(window.getComputedStyle(track).columnGap) || 0;
    }
    function carStep() {
      return tiles[0].getBoundingClientRect().width + carGap();
    }
    function carVisible() {
      var viewport = track.parentElement.clientWidth;
      return Math.max(1, Math.floor((viewport + carGap()) / carStep()));
    }
    function carMax() {
      return Math.max(0, tiles.length - carVisible());
    }
    function applyCarousel() {
      var max = carMax();
      if (carIndex > max) carIndex = max;
      track.style.transform = 'translate3d(' + (-carIndex * carStep()).toFixed(1) + 'px,0,0)';
      nowEl.textContent = String(carIndex + 1);
      totalEl.textContent = String(tiles.length);
      prevBtn.disabled = carIndex === 0;
      nextBtn.disabled = carIndex >= max;
      /* keep clipped tiles out of the tab order so focusing one cannot
         scroll the overflow-hidden strip out of sync with the transform */
      var visible = carVisible();
      tiles.forEach(function (tile, i) {
        tile.tabIndex = (i >= carIndex && i < carIndex + visible) ? 0 : -1;
      });
    }

    /* focusing a tile (keyboard) slides the strip to it */
    tiles.forEach(function (tile, i) {
      tile.addEventListener('focus', function () {
        if (i < carIndex) {
          carIndex = i;
        } else if (i > carIndex + carVisible() - 1) {
          carIndex = Math.min(carMax(), i - carVisible() + 1);
        } else {
          return;
        }
        applyCarousel();
      });
    });

    /* the strip is clipped with overflow:hidden — never let the browser
       scroll the container itself (focus scroll-into-view) */
    var carouselBox = track.parentElement;
    carouselBox.addEventListener('scroll', function () {
      if (carouselBox.scrollLeft !== 0 || carouselBox.scrollTop !== 0) {
        carouselBox.scrollLeft = 0;
        carouselBox.scrollTop = 0;
      }
    });

    prevBtn.addEventListener('click', function () {
      carIndex = Math.max(0, carIndex - 1);
      applyCarousel();
    });
    nextBtn.addEventListener('click', function () {
      carIndex = Math.min(carMax(), carIndex + 1);
      applyCarousel();
    });
    window.addEventListener('resize', applyCarousel);
    applyCarousel();
  }

  /* ---------------------------------------------------------------------
     Active nav link while scrolling
     --------------------------------------------------------------------- */
  var navLinks = slice(document.querySelectorAll('[data-navlink]'));
  var sections = navLinks
    .map(function (link) { return document.querySelector(link.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle('is-active',
            link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { sectionObserver.observe(s); });
  }

  /* ---------------------------------------------------------------------
     Lightbox (opened from the carousel tiles)
     --------------------------------------------------------------------- */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxCap = document.getElementById('lightboxCap');
  var items = slice(document.querySelectorAll('[data-full]'));
  var current = 0;
  var lastFocus = null;

  function show(i) {
    current = (i + items.length) % items.length;
    var item = items[current];
    lightboxImg.src = item.getAttribute('data-full');
    lightboxImg.alt = item.querySelector('img').alt;
    lightboxCap.innerHTML = item.getAttribute('data-caption');
  }
  function openLightbox(i) {
    lastFocus = document.activeElement;
    show(i);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('lightboxClose').focus();
  }
  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  items.forEach(function (item, i) {
    item.addEventListener('click', function () { openLightbox(i); });
  });
  document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
  document.getElementById('lightboxPrev').addEventListener('click', function () { show(current - 1); });
  document.getElementById('lightboxNext').addEventListener('click', function () { show(current + 1); });
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', function (e) {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  /* ---------------------------------------------------------------------
     Enquiry form → composes a mailto: draft (no backend on this mockup)
     --------------------------------------------------------------------- */
  var form = document.getElementById('enquiryForm');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var to = form.getAttribute('data-to');
    var name = document.getElementById('fName').value.trim();
    var email = document.getElementById('fEmail').value.trim();
    var msg = document.getElementById('fMsg').value.trim();
    var subject = 'Enquiry — The McLaughlin Building website';
    var body = name + '\n' + email + '\n\n' + msg + '\n\n—\nSent from the McLaughlin Building design mockup';
    window.location.href = 'mailto:' + to +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  });

  /* ---------------------------------------------------------------------
     Footer year
     --------------------------------------------------------------------- */
  document.getElementById('year').textContent = String(new Date().getFullYear());
})();
