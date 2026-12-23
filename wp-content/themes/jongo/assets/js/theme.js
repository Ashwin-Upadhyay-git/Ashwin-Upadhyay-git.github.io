/**
 * JONGO visitor-controlled light / dark theme switch.
 *
 * The initial value is applied inline in <head> (see functions.php) to avoid
 * a flash before paint. This script only handles toggling, persistence and
 * the accessible state of the switch in the header.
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

	function init() {
		applyTheme(currentTheme(), false);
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
