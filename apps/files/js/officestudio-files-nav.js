/*!
 * SPDX-FileCopyrightText: 2026 OfficeStudio Cloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

(function () {
	'use strict';

	function getWebRoot() {
		return (window.OC && typeof window.OC.webroot === 'string') ? window.OC.webroot : '';
	}

	function indexUrl(path) {
		if (window.OC && typeof window.OC.generateUrl === 'function') {
			return window.OC.generateUrl(path);
		}
		return getWebRoot() + '/index.php' + path;
	}

	function injectFilesNavigationEnhancements() {
		const nav = document.querySelector('#content.app-files .files-navigation');
		if (!nav) {
			return;
		}
		const list = nav.querySelector('ul.app-navigation__list, ul');
		if (!list || !list.parentElement) {
			return;
		}
		const content = list.parentElement;

		if (!nav.querySelector('#osc-files-home-entry')) {
			const homeWrap = document.createElement('div');
			homeWrap.id = 'osc-files-home-entry';
			homeWrap.className = 'osc-files-home-wrap';
			homeWrap.innerHTML =
				'<a class="osc-files-home-link" href="' + indexUrl('/apps/dashboard/') + '">' +
				'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
				'<path d="M3.5 10.5 12 3.5l8.5 7V19a1.5 1.5 0 0 1-1.5 1.5h-4.5v-5.5h-5V20.5H5A1.5 1.5 0 0 1 3.5 19v-8.5Z"/>' +
				'</svg>' +
				'<span>Home</span>' +
				'</a>';
			content.insertBefore(homeWrap, list);
		}
	}

	function boot() {
		const contentEl = document.getElementById('content');
		if (!contentEl || !contentEl.classList.contains('app-files')) {
			return;
		}
		injectFilesNavigationEnhancements();
		const obs = new MutationObserver(() => {
			injectFilesNavigationEnhancements();
		});
		obs.observe(contentEl, { childList: true, subtree: true });
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
})();
