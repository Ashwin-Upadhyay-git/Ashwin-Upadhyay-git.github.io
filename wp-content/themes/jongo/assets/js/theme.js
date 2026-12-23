/**
 * JONGO theme behaviour.
 *
 * - visitor-controlled light / dark theme switch (saved in localStorage)
 * - homepage load sequence: typed headline, logo and capability labels
 * - hover / click description reveals (visible + control only in What we do)
 * - Who we are inline detail disclosure
 * - capability stack panel extension in the hero
 */
(function () {
	var root = document.documentElement;
	var STORAGE_KEY = 'jongo-theme';
	var toggleSelector = '.jongo-theme-toggle .wp-element-button';

	function currentTheme() {
		return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
	}

	function syncSwitch(theme) {
		var next = theme === 'dark' ? 'light' : 'dark';
		var label = 'Switch to ' + next + ' theme';
		var buttons = document.querySelectorAll(toggleSelector);

		for (var i = 0; i < buttons.length; i++) {
			var button = buttons[i];
			button.setAttribute('aria-label', label);
			button.setAttribute('title', label);
			button.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
		}
	}

	function applyTheme(theme, persist) {
		root.setAttribute('data-theme', theme);
		root.style.colorScheme = theme;
		syncSwitch(theme);

		if (persist) {
			try {
				window.localStorage.setItem(STORAGE_KEY, theme);
			} catch (e) {
				// Storage can be unavailable in private mode; the theme still switches.
			}
		}
	}

	function prefersReducedMotion() {
		return (
			window.matchMedia &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches
		);
	}

	/* === description reveals ============================================= */

	function revealTitle(item) {
		var heading = item.querySelector('.jongo-stack__name, h2, h3');
		if (!heading) {
			var band = item.closest('.jongo-band');
			heading = band ? band.querySelector('h2, h3') : null;
		}
		return heading ? heading.textContent.trim() : '';
	}

	function setRevealState(item, open) {
		var button = item.querySelector('.jongo-reveal__toggle');
		var title = revealTitle(item);
		item.classList.toggle('is-open', open);

		if (button) {
			var label = (open ? 'Hide description' : 'Show description') + (title ? ': ' + title : '');
			button.setAttribute('aria-expanded', open ? 'true' : 'false');
			button.setAttribute('aria-label', label);
		} else {
			item.setAttribute('aria-expanded', open ? 'true' : 'false');
		}
	}

	function closeAllReveals() {
		var openItems = document.querySelectorAll('.jongo-reveal.is-open');
		for (var i = 0; i < openItems.length; i++) {
			setRevealState(openItems[i], false);
		}
	}

	function initReveals() {
		var items = document.querySelectorAll('.jongo-reveal');
		var counter = 0;

		function groupOf(item) {
			return item.closest('.jongo-stack, .jongo-services-list, .jongo-caps') || item.parentElement;
		}

		function closeGroup(item, except) {
			var group = groupOf(item);
			if (!group) {
				return;
			}
			var openItems = group.querySelectorAll('.jongo-reveal.is-open');
			for (var i = 0; i < openItems.length; i++) {
				if (openItems[i] !== except) {
					setRevealState(openItems[i], false);
				}
			}
		}

		function toggleItem(item) {
			var open = !item.classList.contains('is-open');
			closeGroup(item, item);
			setRevealState(item, open);
		}

		for (var i = 0; i < items.length; i++) {
			var item = items[i];
			var desc = item.querySelector('.jongo-reveal__desc');
			if (!desc) {
				continue;
			}
			if (!desc.id) {
				desc.id = 'jongo-reveal-' + (++counter);
			}

			/* Only the What we do service rows keep the visible + control. */
			if (item.classList.contains('jongo-service')) {
				var button = document.createElement('button');
				var title = revealTitle(item);
				button.type = 'button';
				button.className = 'jongo-reveal__toggle';
				button.setAttribute('aria-expanded', 'false');
				button.setAttribute('aria-controls', desc.id);
				button.setAttribute('aria-label', 'Show description' + (title ? ': ' + title : ''));
				button.innerHTML = '<span class="jongo-reveal__glyph" aria-hidden="true">+</span>';
				var columns = item.querySelectorAll('.wp-block-column');
				if (columns.length) {
					columns[columns.length - 1].appendChild(button);
				} else {
					item.appendChild(button);
				}
			} else {
				item.classList.add('jongo-reveal--bare');
				item.setAttribute('tabindex', '0');
				item.setAttribute('aria-controls', desc.id);
				item.setAttribute('aria-expanded', 'false');
				item.setAttribute('role', 'group');
			}
		}

		document.addEventListener('click', function (event) {
			var item = event.target.closest ? event.target.closest('.jongo-reveal') : null;
			if (!item) {
				closeAllReveals();
				return;
			}
			if (event.target.closest('a') || event.target.closest('.jongo-reveal__desc')) {
				return;
			}
			if (
				event.target.closest('button, input, textarea, select') &&
				!event.target.closest('.jongo-reveal__toggle')
			) {
				return;
			}
			toggleItem(item);
		});

		document.addEventListener('keydown', function (event) {
			if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
				var target = event.target;
				if (target && target.classList && target.classList.contains('jongo-reveal--bare')) {
					event.preventDefault();
					toggleItem(target);
					return;
				}
			}
			if (event.key !== 'Escape' && event.key !== 'Esc') {
				return;
			}
			closeAllReveals();
		});
	}

	/* === homepage load sequence ========================================== */

	function initHeroType() {
		var hero = document.querySelector('.jongo-hero');
		if (!hero) {
			return;
		}

		var title = hero.querySelector('.jongo-hero__title');
		if (!title || !root.classList.contains('jongo-anim') || prefersReducedMotion()) {
			hero.classList.add('jongo-hero--play');
			return;
		}

		var text = title.textContent.replace(/^\s+|\s+$/g, '');
		if (!text) {
			hero.classList.add('jongo-hero--play');
			return;
		}

		title.textContent = '';
		title.classList.add('jongo-type');
		title.setAttribute('aria-label', text.replace(/\u00a0/g, ' '));

		var chars = [];
		for (var i = 0; i < text.length; i++) {
			var span = document.createElement('span');
			span.className = 'jongo-type__char';
			span.setAttribute('aria-hidden', 'true');
			span.textContent = text.charAt(i);
			title.appendChild(span);
			chars.push(span);
		}

		var caret = document.createElement('span');
		caret.className = 'jongo-type__caret';
		caret.setAttribute('aria-hidden', 'true');
		title.appendChild(caret);
		title.classList.add('jongo-type-ready');

		function placeCaret(rect, atEnd) {
			var box = title.getBoundingClientRect();
			caret.style.left = (atEnd ? rect.right : rect.left) - box.left + 'px';
			caret.style.top = rect.top - box.top + 'px';
			caret.style.height = Math.max(18, rect.height * 0.9) + 'px';
		}

		var firstRect = chars[0].getBoundingClientRect();
		if (firstRect.width || firstRect.height) {
			placeCaret(firstRect, false);
		}

		var index = 0;
		var interval = 22;
		var startDelay = 160;
		var finished = false;

		function finish() {
			if (finished) {
				return;
			}
			finished = true;
			title.classList.add('is-typed');
			caret.classList.add('is-done');
			window.setTimeout(function () {
				hero.classList.add('jongo-hero--play');
			}, 220);
		}

		function tick() {
			if (index >= chars.length) {
				finish();
				return;
			}
			var char = chars[index++];
			char.classList.add('is-visible');
			var rect = char.getBoundingClientRect();
			if (!rect.width || !rect.height) {
				var fallback = chars[Math.max(0, index - 2)];
				rect = fallback ? fallback.getBoundingClientRect() : rect;
			}
			placeCaret(rect, true);
			if (index >= chars.length) {
				finish();
			} else {
				window.setTimeout(tick, interval);
			}
		}

		window.setTimeout(tick, startDelay);
	}

	/* === capability stack extension ====================================== */

	function initShowcase() {
		var showcase = document.querySelector('.jongo-showcase');
		if (!showcase) {
			return;
		}
		var trigger = showcase.querySelector('.jongo-showcase__trigger button, .jongo-showcase__trigger .wp-element-button');
		var panel = showcase.querySelector('.jongo-showcase__panel');
		if (!trigger || !panel) {
			return;
		}
		if (!panel.id) {
			panel.id = 'jongo-capability-stack';
		}
		trigger.setAttribute('aria-controls', panel.id);

		function setShowcase(open) {
			showcase.classList.toggle('is-open', open);
			trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
			trigger.setAttribute('aria-label', open ? 'Hide capability stack' : 'Show capability stack');
			panel.setAttribute('aria-hidden', open ? 'false' : 'true');
			try {
				panel.inert = !open;
			} catch (e) {
				// Older engines still get the focus/tabindex fallback below.
			}

			var rows = panel.querySelectorAll('.jongo-reveal');
			for (var i = 0; i < rows.length; i++) {
				rows[i].setAttribute('tabindex', open ? '0' : '-1');
			}

			if (!open) {
				if (panel.contains(document.activeElement)) {
					trigger.focus();
				}
				var openRows = panel.querySelectorAll('.jongo-reveal.is-open');
				for (var j = 0; j < openRows.length; j++) {
					setRevealState(openRows[j], false);
				}
			}
		}

		setShowcase(false);
		trigger.addEventListener('click', function () {
			setShowcase(!showcase.classList.contains('is-open'));
		});
	}

	/* === Who we are inline details ======================================= */

	function initIntro() {
		var intro = document.querySelector('.jongo-intro');
		if (!intro) {
			return;
		}
		var details = intro.querySelector('.jongo-intro__details');
		var button = intro.querySelector('.jongo-intro__toggle button');
		if (!details || !button) {
			return;
		}
		if (!details.id) {
			details.id = 'jongo-intro-details';
		}
		button.setAttribute('aria-controls', details.id);

		function setIntro(open) {
			intro.classList.toggle('is-open', open);
			button.setAttribute('aria-expanded', open ? 'true' : 'false');
			button.setAttribute('aria-label', open ? 'View less about JONGO' : 'View more about JONGO');
			button.textContent = open ? 'View less' : 'View more';
			details.setAttribute('aria-hidden', open ? 'false' : 'true');
			try {
				details.inert = !open;
			} catch (e) {
				// The content is text only; no fallback needed.
			}
		}

		setIntro(false);
		button.addEventListener('click', function () {
			setIntro(!intro.classList.contains('is-open'));
		});
	}

	function init() {
		applyTheme(currentTheme(), false);
		initHeroType();
		initReveals();
		initShowcase();
		initIntro();
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}

	document.addEventListener('click', function (event) {
		var button = event.target.closest ? event.target.closest(toggleSelector) : null;

		if (!button) {
			return;
		}

		event.preventDefault();

		var next = currentTheme() === 'dark' ? 'light' : 'dark';

		if (!prefersReducedMotion()) {
			root.classList.add('theme-switching');
			window.setTimeout(function () {
				root.classList.remove('theme-switching');
			}, 420);
		}

		applyTheme(next, true);
	});
})();
