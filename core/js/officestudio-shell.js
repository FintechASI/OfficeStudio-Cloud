/*!
 * SPDX-FileCopyrightText: 2026 OfficeStudio Cloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

(function () {
	'use strict';

	const SEARCH_PLACEHOLDER = 'Search files, folders, and OfficeStudio';

	function getWebRoot() {
		if (window.OC && typeof window.OC.webroot === 'string') {
			return window.OC.webroot;
		}
		return '';
	}

	function indexUrl(path) {
		if (window.OC && typeof window.OC.generateUrl === 'function') {
			return window.OC.generateUrl(path);
		}
		return getWebRoot() + '/index.php' + path;
	}

	function applySearchPlaceholder() {
		const root = document.querySelector('#header .header-center') || document.getElementById('unified-search');
		if (!root) {
			return;
		}
		const label = root.querySelector('.unified-search-input__label');
		if (label && label.textContent !== SEARCH_PLACEHOLDER) {
			label.textContent = SEARCH_PLACEHOLDER;
		}
		const input = root.querySelector('.unified-search-input__input');
		if (input) {
			if (input.getAttribute('aria-label') !== SEARCH_PLACEHOLDER) {
				input.setAttribute('aria-label', SEARCH_PLACEHOLDER);
			}
		}
		const mobileBtn = root.querySelector('#unified-search-trigger button');
		if (mobileBtn && mobileBtn.getAttribute('aria-label') !== SEARCH_PLACEHOLDER) {
			mobileBtn.setAttribute('aria-label', SEARCH_PLACEHOLDER);
		}
	}

	function observeUnifiedSearch() {
		const headerCenter = document.querySelector('#header .header-center') || document.getElementById('header');
		if (!headerCenter) {
			return;
		}
		applySearchPlaceholder();
		const observer = new MutationObserver(() => {
			applySearchPlaceholder();
		});
		observer.observe(headerCenter, { childList: true, subtree: true });
	}

	function closeAllShellPopovers(exceptEl) {
		document.querySelectorAll('.osc-shell-popover.is-open').forEach((pop) => {
			if (pop !== exceptEl) {
				pop.classList.remove('is-open');
				const ownerId = pop.getAttribute('data-trigger-id');
				if (ownerId) {
					const btn = document.getElementById(ownerId);
					if (btn) {
						btn.setAttribute('aria-expanded', 'false');
					}
				}
			}
		});
	}

	function decodeInitialState(app, key, fallback) {
		try {
			const input = document.querySelector(
				'input#initial-state-' + app + '-' + key
			);
			if (input && input.value) {
				return JSON.parse(atob(input.value));
			}
		} catch (err) {
			// Ignore malformed state
		}
		return fallback;
	}

	function setupNotificationsFallback() {
		const slot = document.getElementById('notifications');
		if (!slot) {
			return;
		}
		// Give external notifications app a chance to mount first; only provide fallback if empty.
		window.setTimeout(() => {
			if (slot.children.length > 0) {
				return;
			}
			const wrapper = document.createElement('div');
			wrapper.className = 'osc-header-popover-anchor';

			const btn = document.createElement('button');
			btn.type = 'button';
			btn.id = 'osc-notifications-trigger';
			btn.className = 'osc-header-icon-btn';
			btn.title = 'Notifications';
			btn.setAttribute('aria-label', 'Notifications');
			btn.setAttribute('aria-haspopup', 'dialog');
			btn.setAttribute('aria-expanded', 'false');
			btn.innerHTML =
				'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
				'<path d="M18 8.4a6 6 0 1 0-12 0c0 6.2-2.6 7.8-2.6 7.8h17.2S18 14.6 18 8.4Z"/>' +
				'<path d="M13.73 20a2 2 0 0 1-3.46 0"/>' +
				'</svg>';

			const pop = document.createElement('div');
			pop.className = 'osc-shell-popover osc-notifications-popover';
			pop.setAttribute('role', 'dialog');
			pop.setAttribute('aria-label', 'Notifications');
			pop.setAttribute('data-trigger-id', 'osc-notifications-trigger');
			pop.innerHTML =
				'<div class="osc-shell-popover__header">' +
				'<span>Notifications</span>' +
				'</div>' +
				'<div class="osc-shell-popover__body" id="osc-notifications-body">' +
				'<div class="osc-shell-empty">' +
				'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
				'<path d="M18 8.4a6 6 0 1 0-12 0c0 6.2-2.6 7.8-2.6 7.8h17.2S18 14.6 18 8.4Z"/>' +
				'<path d="M13.73 20a2 2 0 0 1-3.46 0"/>' +
				'</svg>' +
				'<p class="osc-shell-empty__title">No new notifications</p>' +
				'<p class="osc-shell-empty__desc">Activity and sharing updates will appear here.</p>' +
				'</div>' +
				'</div>';

			let checkedApi = false;
			btn.addEventListener('click', (e) => {
				e.stopPropagation();
				const willOpen = !pop.classList.contains('is-open');
				closeAllShellPopovers(pop);
				pop.classList.toggle('is-open', willOpen);
				btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');

				if (willOpen && !checkedApi) {
					checkedApi = true;
					const token = document.head?.dataset?.requesttoken || '';
					fetch(getWebRoot() + '/ocs/v2.php/apps/notifications/api/v2/notifications?format=json', {
						headers: {
							'OCS-APIRequest': 'true',
							requesttoken: token,
						},
						credentials: 'same-origin',
					})
						.then((res) => (res.ok ? res.json() : null))
						.then((payload) => {
							const items = payload?.ocs?.data;
							if (!Array.isArray(items) || items.length === 0) {
								return;
							}
							const body = pop.querySelector('#osc-notifications-body');
							if (!body) {
								return;
							}
							body.innerHTML = '';
							const list = document.createElement('ul');
							list.className = 'osc-notifications-list';
							items.slice(0, 8).forEach((n) => {
								const li = document.createElement('li');
								li.className = 'osc-notifications-item';
								const title = document.createElement('div');
								title.className = 'osc-notifications-item__title';
								title.textContent = n.subject || 'Notification';
								li.appendChild(title);
								if (n.message) {
									const msg = document.createElement('div');
									msg.className = 'osc-notifications-item__msg';
									msg.textContent = n.message;
									li.appendChild(msg);
								}
								list.appendChild(li);
							});
							body.appendChild(list);
						})
						.catch(() => {
							// Notifications app not installed; keep empty state.
						});
				}
			});

			pop.addEventListener('click', (e) => e.stopPropagation());
			wrapper.appendChild(btn);
			wrapper.appendChild(pop);
			slot.appendChild(wrapper);
		}, 220);
	}

	function setupRightLauncher() {
		const btn = document.getElementById('osc-header-launcher');
		if (!btn || !btn.parentElement) {
			return;
		}
		btn.parentElement.classList.add('osc-header-popover-anchor');

		const pop = document.createElement('div');
		pop.className = 'osc-shell-popover osc-launcher-popover';
		pop.setAttribute('role', 'menu');
		pop.setAttribute('aria-label', 'Applications');
		pop.setAttribute('data-trigger-id', 'osc-header-launcher');

		const apps = decodeInitialState('core', 'apps', []);
		const header = document.createElement('div');
		header.className = 'osc-shell-popover__header';
		header.innerHTML = '<span>OfficeStudio Cloud Apps</span>';
		pop.appendChild(header);

		const grid = document.createElement('div');
		grid.className = 'osc-launcher-grid';

		const items = Array.isArray(apps) && apps.length > 0
			? apps
			: [
				{ id: 'dashboard', name: 'Home', href: indexUrl('/apps/dashboard/'), icon: getWebRoot() + '/apps/dashboard/img/dashboard.svg' },
				{ id: 'files', name: 'Files', href: indexUrl('/apps/files/'), icon: getWebRoot() + '/apps/files/img/app.svg' },
			];

		items.forEach((app) => {
			const a = document.createElement('a');
			a.className = 'osc-launcher-tile' + (app.active ? ' is-active' : '');
			a.href = app.href || '#';
			a.setAttribute('role', 'menuitem');

			const iconWrap = document.createElement('span');
			iconWrap.className = 'osc-launcher-tile__icon';
			if (app.icon) {
				const img = document.createElement('img');
				img.src = app.icon;
				img.alt = '';
				img.width = 22;
				img.height = 22;
				iconWrap.appendChild(img);
			}

			const name = document.createElement('span');
			name.className = 'osc-launcher-tile__label';
			name.textContent = app.id === 'dashboard' ? 'Home' : (app.name || app.id);

			a.appendChild(iconWrap);
			a.appendChild(name);
			grid.appendChild(a);
		});

		// Preserve quick access to Nextcloud Contacts menu
		const contactsAction = document.createElement('button');
		contactsAction.type = 'button';
		contactsAction.className = 'osc-launcher-tile osc-launcher-tile--button';
		contactsAction.setAttribute('role', 'menuitem');
		contactsAction.innerHTML =
			'<span class="osc-launcher-tile__icon">' +
			'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
			'<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/>' +
			'<circle cx="17" cy="9.5" r="2.4"/><path d="M15.5 19a4.2 4.2 0 0 1 5-3.8"/>' +
			'</svg>' +
			'</span>' +
			'<span class="osc-launcher-tile__label">Contacts</span>';
		contactsAction.addEventListener('click', () => {
			closeAllShellPopovers();
			const contactsTrigger = document.querySelector('#contactsmenu button');
			if (contactsTrigger) {
				contactsTrigger.click();
			} else {
				window.location.href = indexUrl('/settings/user');
			}
		});
		grid.appendChild(contactsAction);

		pop.appendChild(grid);

		const footer = document.createElement('div');
		footer.className = 'osc-shell-popover__footer';
		const settingsLink = document.createElement('a');
		settingsLink.href = indexUrl('/settings/user');
		settingsLink.textContent = 'Account & sync settings';
		footer.appendChild(settingsLink);
		pop.appendChild(footer);

		btn.addEventListener('click', (e) => {
			e.stopPropagation();
			const willOpen = !pop.classList.contains('is-open');
			closeAllShellPopovers(pop);
			pop.classList.toggle('is-open', willOpen);
			btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
		});

		pop.addEventListener('click', (e) => e.stopPropagation());
		btn.parentElement.appendChild(pop);
	}

	const SUITE_APP_LABELS = {
		mail: 'Mail',
		docs: 'Docs',
		spreadsheet: 'Spreadsheet',
		slideshows: 'SlideShows',
		design: 'Design',
		pdf: 'PDF',
		sign: 'Sign',
		chat: 'Chat',
		ai: 'AI Assistant',
	};

	const SUITE_NC_APP_MAP = {
		mail: ['mail'],
		chat: ['spreed', 'talk'],
		docs: ['richdocuments', 'text'],
	};

	function showSuiteShellNotice(message) {
		let toast = document.getElementById('osc-suite-shell-toast');
		if (!toast) {
			toast = document.createElement('div');
			toast.id = 'osc-suite-shell-toast';
			toast.className = 'osc-suite-shell-toast';
			toast.setAttribute('role', 'status');
			document.body.appendChild(toast);
		}
		toast.textContent = message;
		toast.classList.add('is-visible');
		window.clearTimeout(toast._timer);
		toast._timer = window.setTimeout(() => {
			toast.classList.remove('is-visible');
		}, 3400);
	}

	function setupOfficeStudioColumn() {
		const sidebar = document.getElementById('os-sidebar');
		if (!sidebar) {
			return;
		}
		const installedApps = decodeInitialState('core', 'apps', []);
		const byId = new Map();
		if (Array.isArray(installedApps)) {
			installedApps.forEach((a) => {
				if (a && a.id && a.href) {
					byId.set(String(a.id).toLowerCase(), a.href);
				}
			});
		}

		sidebar.querySelectorAll('button[data-os-app]').forEach((btn) => {
			btn.addEventListener('click', () => {
				const appKey = btn.getAttribute('data-os-app') || '';
				const candidates = SUITE_NC_APP_MAP[appKey] || [appKey];
				for (const id of candidates) {
					if (byId.has(id)) {
						window.location.href = byId.get(id);
						return;
					}
				}
				const label = SUITE_APP_LABELS[appKey] || appKey;
				showSuiteShellNotice('OfficeStudio ' + label + ' web application integration is not yet connected.');
			});
		});
	}

	function initShell() {
		observeUnifiedSearch();
		setupNotificationsFallback();
		setupRightLauncher();
		setupOfficeStudioColumn();

		document.addEventListener('click', () => {
			closeAllShellPopovers();
		});
		document.addEventListener('keydown', (e) => {
			if (e.key === 'Escape') {
				closeAllShellPopovers();
			}
		});
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initShell);
	} else {
		initShell();
	}
})();

