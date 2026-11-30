/*!
 * SPDX-FileCopyrightText: 2026 OfficeStudio Cloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

(function () {
	'use strict';

	const FOLDERS_COLLAPSED_KEY = 'osc.dashboard.suggestedCollapsed';
	const RECENT_COLLAPSED_KEY = 'osc.dashboard.recentCollapsed';

	function escapeHtml(str) {
		return String(str ?? '')
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#39;');
	}

	function getWebRoot() {
		return (window.OC && typeof window.OC.webroot === 'string') ? window.OC.webroot : '';
	}

	function indexUrl(path) {
		if (window.OC && typeof window.OC.generateUrl === 'function') {
			return window.OC.generateUrl(path);
		}
		return getWebRoot() + '/index.php' + path;
	}

	function getRequestToken() {
		return document.head?.dataset?.requesttoken || (window.OC && window.OC.requestToken) || '';
	}

	function getCurrentUserId() {
		return document.head?.dataset?.user || 'admin';
	}

	function getCurrentDisplayName() {
		return document.head?.dataset?.userDisplayname || getCurrentUserId();
	}

	function decodeInitialState(app, key, fallback) {
		try {
			const el = document.querySelector('input#initial-state-' + app + '-' + key);
			if (el && el.value) {
				return JSON.parse(atob(el.value));
			}
		} catch (e) {
			// Fallback on malformed payload
		}
		return fallback;
	}

	function formatBytes(bytes) {
		const b = Math.max(0, Number(bytes) || 0);
		if (b === 0) {
			return '0 B';
		}
		if (b < 1024) {
			return Math.round(b) + ' B';
		}
		const units = ['KB', 'MB', 'GB', 'TB', 'PB'];
		let val = b / 1024;
		let unitIdx = 0;
		while (val >= 1024 && unitIdx < units.length - 1) {
			val /= 1024;
			unitIdx++;
		}
		const rounded = val >= 100 ? val.toFixed(0) : (val >= 10 ? val.toFixed(1) : val.toFixed(2).replace(/\.00$/, '.0'));
		return rounded + ' ' + units[unitIdx];
	}

	function formatActivityReason(item) {
		const ts = Number(item?.mtime) || 0;
		const prefix = item?.isSharedWithMe ? 'Shared' : 'You modified';
		if (ts <= 0) {
			return prefix;
		}
		const d = new Date(ts * 1000);
		const now = new Date();
		try {
			const opts = d.getFullYear() === now.getFullYear()
				? { month: 'short', day: 'numeric' }
				: { month: 'short', day: 'numeric', year: 'numeric' };
			const datePart = new Intl.DateTimeFormat(undefined, opts).format(d);
			return prefix + ' \u2022 ' + datePart;
		} catch (e) {
			return prefix + ' \u2022 ' + d.toLocaleDateString();
		}
	}

	function renderFolderCardIcon(isShared) {
		if (isShared) {
			return (
				'<span class="osc-folder-card__icon" aria-hidden="true">' +
				'<svg width="24" height="20" viewBox="0 0 24 20" fill="currentColor">' +
				'<path d="M2.2 3.2A2.2 2.2 0 0 1 4.4 1h4.8c.58 0 1.14.24 1.54.67l1.36 1.48c.2.22.48.35.78.35h6.72a2.2 2.2 0 0 1 2.2 2.2v11.1a2.2 2.2 0 0 1-2.2 2.2H4.4a2.2 2.2 0 0 1-2.2-2.2V3.2Z"/>' +
				'<circle cx="12" cy="9.6" r="1.9" fill="#F0F4F9"/>' +
				'<path d="M8.6 15.2c0-1.7 1.52-2.8 3.4-2.8s3.4 1.1 3.4 2.8v.5H8.6v-.5Z" fill="#F0F4F9"/>' +
				'</svg></span>'
			);
		}
		return (
			'<span class="osc-folder-card__icon" aria-hidden="true">' +
			'<svg width="24" height="20" viewBox="0 0 24 20" fill="currentColor">' +
			'<path d="M2.2 3.2A2.2 2.2 0 0 1 4.4 1h4.8c.58 0 1.14.24 1.54.67l1.36 1.48c.2.22.48.35.78.35h6.72a2.2 2.2 0 0 1 2.2 2.2v11.1a2.2 2.2 0 0 1-2.2 2.2H4.4a2.2 2.2 0 0 1-2.2-2.2V3.2Z"/>' +
			'</svg></span>'
		);
	}

	function renderFileKindIcon(iconKind) {
		switch (iconKind) {
			case 'folder':
				return (
					'<span class="osc-item-icon osc-item-icon--folder" aria-hidden="true">' +
					'<svg width="20" height="17" viewBox="0 0 24 20" fill="currentColor">' +
					'<path d="M2.4 3.2A2.2 2.2 0 0 1 4.6 1h4.6c.6 0 1.2.26 1.6.72l1.35 1.53c.2.22.48.35.78.35h6.47a2.2 2.2 0 0 1 2.2 2.2v10.8a2.2 2.2 0 0 1-2.2 2.2H4.6a2.2 2.2 0 0 1-2.2-2.2V3.2Z"/>' +
					'</svg></span>'
				);
			case 'code':
				return (
					'<span class="osc-item-icon osc-item-icon--badge osc-item-icon--code" aria-hidden="true">' +
					'<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
					'<polyline points="7.2 6.2 3.4 10 7.2 13.8"/><polyline points="12.8 6.2 16.6 10 12.8 13.8"/>' +
					'</svg></span>'
				);
			case 'docs':
				return (
					'<span class="osc-item-icon osc-item-icon--badge osc-item-icon--docs" aria-hidden="true">' +
					'<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round">' +
					'<path d="M4.5 6h11M4.5 10h11M4.5 14h7"/>' +
					'</svg></span>'
				);
			case 'spreadsheet':
				return (
					'<span class="osc-item-icon osc-item-icon--badge osc-item-icon--sheet" aria-hidden="true">' +
					'<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
					'<rect x="3.2" y="3.8" width="13.6" height="12.4" rx="1.4"/>' +
					'<path d="M3.2 8.2h13.6M3.2 12.2h13.6M8.8 3.8v12.4"/>' +
					'</svg></span>'
				);
			case 'slideshows':
				return (
					'<span class="osc-item-icon osc-item-icon--badge osc-item-icon--slide" aria-hidden="true">' +
					'<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
					'<rect x="3" y="4" width="14" height="9.5" rx="1.5"/>' +
					'<path d="M10 13.5v3M7.2 16.5h5.6"/>' +
					'</svg></span>'
				);
			case 'design':
				return (
					'<span class="osc-item-icon osc-item-icon--badge osc-item-icon--design" aria-hidden="true">' +
					'<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
					'<circle cx="10" cy="5" r="2"/><circle cx="5.2" cy="14.5" r="2"/><circle cx="14.8" cy="14.5" r="2"/>' +
					'<path d="M9 6.8 6.2 12.7M11 6.8l2.8 5.9M7.2 14.5h5.6"/>' +
					'</svg></span>'
				);
			case 'pdf':
				return '<span class="osc-item-icon osc-item-icon--badge osc-item-icon--pdf" aria-hidden="true">PDF</span>';
			case 'sign':
				return (
					'<span class="osc-item-icon osc-item-icon--badge osc-item-icon--sign" aria-hidden="true">' +
					'<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
					'<path d="M3 13.5c2-3 3.5-6 4.5-6s-.5 6 1.8 6c1.5 0 2.2-2.8 3.2-2.8s.8 2.8 2.4 2.8c1 0 1.7-.7 2.1-1.5"/>' +
					'<path d="M3 16.2h14"/>' +
					'</svg></span>'
				);
			case 'photo':
				return (
					'<span class="osc-item-icon osc-item-icon--badge osc-item-icon--photo" aria-hidden="true">' +
					'<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
					'<circle cx="6.6" cy="6.8" r="1.5" fill="#FFFFFF" stroke="none"/>' +
					'<path d="m2.8 15 4.4-4.6 3.3 3.2 2.6-2.4 4.1 3.8H2.8Z" fill="#FFFFFF" stroke="none"/>' +
					'</svg></span>'
				);
			default:
				return (
					'<span class="osc-item-icon osc-item-icon--badge osc-item-icon--file" aria-hidden="true">' +
					'<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
					'<path d="M5 2.8h6.4L15.4 6.8V17a1.2 1.2 0 0 1-1.2 1.2H5A1.2 1.2 0 0 1 3.8 17V4A1.2 1.2 0 0 1 5 2.8Z"/>' +
					'<path d="M11.2 2.8v4.2h4.2"/>' +
					'</svg></span>'
				);
		}
	}

	function ownerAvatarColor(seed) {
		const palette = [
			{ bg: '#FDE8E0', fg: '#B43E22' },
			{ bg: '#E0EAFF', fg: '#1D4ED8' },
			{ bg: '#DCFCE7', fg: '#15803D' },
			{ bg: '#F3E8FF', fg: '#7E22CE' },
			{ bg: '#CCFBF1', fg: '#0F766E' },
		];
		const s = String(seed || 'u');
		let hash = 0;
		for (let i = 0; i < s.length; i++) {
			hash = ((hash << 5) - hash) + s.charCodeAt(i);
			hash |= 0;
		}
		return palette[Math.abs(hash) % palette.length];
	}

	function showToast(message, isError) {
		let container = document.getElementById('osc-toast-stack');
		if (!container) {
			container = document.createElement('div');
			container.id = 'osc-toast-stack';
			container.className = 'osc-toast-stack';
			document.body.appendChild(container);
		}
		const toast = document.createElement('div');
		toast.className = 'osc-toast' + (isError ? ' osc-toast--error' : '');
		toast.setAttribute('role', 'status');
		toast.textContent = message;
		container.appendChild(toast);

		window.setTimeout(() => {
			toast.classList.add('is-leaving');
			window.setTimeout(() => toast.remove(), 220);
		}, 3600);
	}

	function buildDefaultOverview() {
		const uid = getCurrentUserId();
		return {
			storage: {
				used: 0,
				free: 0,
				total: 0,
				quota: -3,
				relative: 0,
				categories: { files: 0, photos: 0, officestudio: 0, other: 0 },
			},
			suggestedFolders: [],
			recentItems: [],
			links: {
				home: indexUrl('/apps/dashboard/'),
				myFiles: indexUrl('/apps/files/files'),
				sharedWithMe: indexUrl('/apps/files/sharingin'),
				sharesOverview: indexUrl('/apps/files/shareoverview'),
				recent: indexUrl('/apps/files/recent'),
				favorites: indexUrl('/apps/files/favorites'),
				trash: indexUrl('/apps/files/trashbin'),
				syncSettings: indexUrl('/settings/user/sync-clients'),
				personalSettings: indexUrl('/settings/user'),
				davFilesRoot: getWebRoot() + '/remote.php/dav/files/' + encodeURIComponent(uid),
			},
		};
	}

	function initDashboard() {
		const contentEl = document.getElementById('content');
		if (!contentEl || !contentEl.classList.contains('app-dashboard')) {
			return;
		}
		if (document.getElementById('osc-dashboard-shell')) {
			return;
		}

		let state = decodeInitialState('dashboard', 'workspaceOverview', null) || buildDefaultOverview();
		let suggestedCollapsed = window.localStorage.getItem(FOLDERS_COLLAPSED_KEY) === '1';
		let recentCollapsed = window.localStorage.getItem(RECENT_COLLAPSED_KEY) === '1';
		let uploadingCount = 0;

		const vueMount = document.getElementById('app-content-vue');

		const fileInput = document.createElement('input');
		fileInput.type = 'file';
		fileInput.multiple = true;
		fileInput.hidden = true;

		const folderInput = document.createElement('input');
		folderInput.type = 'file';
		folderInput.multiple = true;
		folderInput.setAttribute('webkitdirectory', '');
		folderInput.setAttribute('directory', '');
		folderInput.hidden = true;

		document.body.appendChild(fileInput);
		document.body.appendChild(folderInput);

		// Columns 2, 3, and 4 inside #content (beside global Column 1 #os-sidebar)
		const shell = document.createElement('div');
		shell.id = 'osc-dashboard-shell';
		shell.className = 'osc-dashboard-shell';

		const mobileBackdrop = document.createElement('div');
		mobileBackdrop.className = 'osc-sidebar-backdrop';

		const sidebar = document.createElement('aside');
		sidebar.className = 'osc-dash-sidebar';
		sidebar.setAttribute('aria-label', 'Cloud navigation');

		const main = document.createElement('section');
		main.className = 'osc-dash-main';
		main.setAttribute('aria-label', 'Main workspace');

		const rail = document.createElement('aside');
		rail.className = 'osc-dash-rail';
		rail.setAttribute('aria-label', 'Storage and quick actions');

		shell.appendChild(mobileBackdrop);
		shell.appendChild(sidebar);
		shell.appendChild(main);
		shell.appendChild(rail);

		contentEl.appendChild(shell);

		// Preserve Nextcloud Vue mount cleanly without visual clutter
		const widgetsSection = document.createElement('div');
		widgetsSection.className = 'osc-legacy-widgets';
		widgetsSection.hidden = true;
		if (vueMount) {
			widgetsSection.appendChild(vueMount);
		}
		contentEl.appendChild(widgetsSection);

		const contextMenu = document.createElement('div');
		contextMenu.className = 'osc-context-menu';
		contextMenu.setAttribute('role', 'menu');
		document.body.appendChild(contextMenu);

		const modalHost = document.createElement('div');
		modalHost.className = 'osc-modal-backdrop';
		modalHost.hidden = true;
		document.body.appendChild(modalHost);

		function closeContextMenu() {
			contextMenu.classList.remove('is-open');
			contextMenu.innerHTML = '';
		}

		function closeNewDropdown() {
			const menu = sidebar.querySelector('.osc-new-menu');
			const btn = sidebar.querySelector('.osc-new-btn');
			if (menu) {
				menu.classList.remove('is-open');
			}
			if (btn) {
				btn.setAttribute('aria-expanded', 'false');
			}
		}

		function closeMobileSidebar() {
			shell.classList.remove('is-sidebar-open');
		}

		function closeModal() {
			modalHost.hidden = true;
			modalHost.innerHTML = '';
		}

		async function refreshOverview() {
			try {
				const res = await fetch(indexUrl('/apps/dashboard/api/v1/workspace-overview'), {
					headers: {
						Accept: 'application/json',
						requesttoken: getRequestToken(),
					},
					credentials: 'same-origin',
				});
				if (!res.ok) {
					return false;
				}
				const next = await res.json();
				if (next && next.storage) {
					state = next;
					renderAll();
					return true;
				}
			} catch (err) {
				// Keep current state on transient network failure
			}
			return false;
		}

		async function uploadFileList(files) {
			const list = Array.from(files || []);
			if (list.length === 0) {
				return;
			}
			const davRoot = (state.links?.davFilesRoot || (getWebRoot() + '/remote.php/dav/files/' + encodeURIComponent(getCurrentUserId()))).replace(/\/+$/, '');
			const createdDirs = new Set();

			uploadingCount += list.length;
			renderUploadBanner();

			let uploadedOk = 0;
			for (const file of list) {
				try {
					const relPath = (file.webkitRelativePath && file.webkitRelativePath.includes('/'))
						? file.webkitRelativePath
						: file.name;
					const segments = relPath.split('/').filter(Boolean);
					if (segments.length > 1) {
						let accum = '';
						for (let i = 0; i < segments.length - 1; i++) {
							accum += '/' + encodeURIComponent(segments[i]);
							if (!createdDirs.has(accum)) {
								createdDirs.add(accum);
								await fetch(davRoot + accum, {
									method: 'MKCOL',
									headers: { requesttoken: getRequestToken() },
									credentials: 'same-origin',
								}).catch(() => {});
							}
						}
					}
					const encodedPath = segments.map(encodeURIComponent).join('/');
					const putRes = await fetch(davRoot + '/' + encodedPath, {
						method: 'PUT',
						headers: {
							requesttoken: getRequestToken(),
							'Content-Type': file.type || 'application/octet-stream',
						},
						body: file,
						credentials: 'same-origin',
					});
					if (putRes.ok || putRes.status === 201 || putRes.status === 204) {
						uploadedOk++;
					} else {
						showToast('Failed to upload "' + file.name + '"', true);
					}
				} catch (err) {
					showToast('Error uploading "' + file.name + '"', true);
				} finally {
					uploadingCount = Math.max(0, uploadingCount - 1);
					renderUploadBanner();
				}
			}

			if (uploadedOk > 0) {
				showToast(uploadedOk === 1 ? 'Uploaded 1 file to My Files' : 'Uploaded ' + uploadedOk + ' files to My Files', false);
				await refreshOverview();
			}
		}

		fileInput.addEventListener('change', () => {
			if (fileInput.files && fileInput.files.length > 0) {
				uploadFileList(fileInput.files);
			}
			fileInput.value = '';
		});

		folderInput.addEventListener('change', () => {
			if (folderInput.files && folderInput.files.length > 0) {
				uploadFileList(folderInput.files);
			}
			folderInput.value = '';
		});

		function openNewFolderModal() {
			modalHost.hidden = false;
			modalHost.innerHTML =
				'<div class="osc-modal" role="dialog" aria-modal="true" aria-labelledby="osc-modal-title">' +
				'<div class="osc-modal__header">' +
				'<h3 id="osc-modal-title">New Folder</h3>' +
				'<button type="button" class="osc-modal__close" aria-label="Close">&times;</button>' +
				'</div>' +
				'<form class="osc-modal__form" id="osc-new-folder-form">' +
				'<label class="osc-modal__label" for="osc-folder-name-input">Folder name</label>' +
				'<input type="text" id="osc-folder-name-input" class="osc-modal__input" placeholder="Untitled folder" required maxlength="200" autocomplete="off">' +
				'<p class="osc-modal__error" id="osc-folder-error" hidden></p>' +
				'<div class="osc-modal__actions">' +
				'<button type="button" class="osc-btn osc-btn--secondary" data-close-modal>Cancel</button>' +
				'<button type="submit" class="osc-btn osc-btn--primary" id="osc-folder-submit">Create folder</button>' +
				'</div>' +
				'</form>' +
				'</div>';

			const input = modalHost.querySelector('#osc-folder-name-input');
			const errEl = modalHost.querySelector('#osc-folder-error');
			const form = modalHost.querySelector('#osc-new-folder-form');
			const submitBtn = modalHost.querySelector('#osc-folder-submit');

			modalHost.querySelector('.osc-modal__close').addEventListener('click', closeModal);
			modalHost.querySelector('[data-close-modal]').addEventListener('click', closeModal);
			window.setTimeout(() => input?.focus(), 20);

			form.addEventListener('submit', async (e) => {
				e.preventDefault();
				const rawName = (input.value || '').trim();
				if (!rawName || rawName === '.' || rawName === '..' || /[\\/]/.test(rawName)) {
					errEl.textContent = 'Please enter a valid folder name without slashes.';
					errEl.hidden = false;
					return;
				}
				submitBtn.disabled = true;
				submitBtn.textContent = 'Creating\u2026';
				const davRoot = (state.links?.davFilesRoot || (getWebRoot() + '/remote.php/dav/files/' + encodeURIComponent(getCurrentUserId()))).replace(/\/+$/, '');
				try {
					const res = await fetch(davRoot + '/' + encodeURIComponent(rawName), {
						method: 'MKCOL',
						headers: {
							requesttoken: getRequestToken(),
							Overwrite: 'F',
						},
						credentials: 'same-origin',
					});
					if (res.status === 201) {
						closeModal();
						showToast('Created folder "' + rawName + '"', false);
						await refreshOverview();
					} else if (res.status === 405) {
						errEl.textContent = 'A folder or file with that name already exists.';
						errEl.hidden = false;
						submitBtn.disabled = false;
						submitBtn.textContent = 'Create folder';
					} else {
						errEl.textContent = 'Could not create folder (HTTP ' + res.status + ').';
						errEl.hidden = false;
						submitBtn.disabled = false;
						submitBtn.textContent = 'Create folder';
					}
				} catch (err) {
					errEl.textContent = 'Network error while creating folder.';
					errEl.hidden = false;
					submitBtn.disabled = false;
					submitBtn.textContent = 'Create folder';
				}
			});
		}

		function openRenameModal(item) {
			modalHost.hidden = false;
			modalHost.innerHTML =
				'<div class="osc-modal" role="dialog" aria-modal="true" aria-labelledby="osc-rename-title">' +
				'<div class="osc-modal__header">' +
				'<h3 id="osc-rename-title">Rename ' + (item.type === 'folder' ? 'Folder' : 'File') + '</h3>' +
				'<button type="button" class="osc-modal__close" aria-label="Close">&times;</button>' +
				'</div>' +
				'<form class="osc-modal__form" id="osc-rename-form">' +
				'<label class="osc-modal__label" for="osc-rename-input">New name</label>' +
				'<input type="text" id="osc-rename-input" class="osc-modal__input" required maxlength="200" autocomplete="off">' +
				'<p class="osc-modal__error" id="osc-rename-error" hidden></p>' +
				'<div class="osc-modal__actions">' +
				'<button type="button" class="osc-btn osc-btn--secondary" data-close-modal>Cancel</button>' +
				'<button type="submit" class="osc-btn osc-btn--primary" id="osc-rename-submit">Save</button>' +
				'</div>' +
				'</form>' +
				'</div>';

			const input = modalHost.querySelector('#osc-rename-input');
			input.value = item.name || '';
			const errEl = modalHost.querySelector('#osc-rename-error');
			const submitBtn = modalHost.querySelector('#osc-rename-submit');

			modalHost.querySelector('.osc-modal__close').addEventListener('click', closeModal);
			modalHost.querySelector('[data-close-modal]').addEventListener('click', closeModal);
			window.setTimeout(() => {
				input.focus();
				const dotIdx = item.type === 'file' ? input.value.lastIndexOf('.') : -1;
				input.setSelectionRange(0, dotIdx > 0 ? dotIdx : input.value.length);
			}, 20);

			modalHost.querySelector('#osc-rename-form').addEventListener('submit', async (e) => {
				e.preventDefault();
				const nextName = (input.value || '').trim();
				if (!nextName || nextName === '.' || nextName === '..' || /[\\/]/.test(nextName)) {
					errEl.textContent = 'Please enter a valid name without slashes.';
					errEl.hidden = false;
					return;
				}
				if (nextName === item.name) {
					closeModal();
					return;
				}
				submitBtn.disabled = true;
				submitBtn.textContent = 'Saving\u2026';

				const parentParts = String(item.parentDir || '/').split('/').filter(Boolean).map(encodeURIComponent);
				const davRoot = (state.links?.davFilesRoot || '').replace(/\/+$/, '');
				const destPath = davRoot + (parentParts.length ? '/' + parentParts.join('/') : '') + '/' + encodeURIComponent(nextName);
				const destinationUrl = window.location.origin + destPath;

				try {
					const res = await fetch(item.davUrl, {
						method: 'MOVE',
						headers: {
							requesttoken: getRequestToken(),
							Destination: destinationUrl,
							Overwrite: 'F',
						},
						credentials: 'same-origin',
					});
					if (res.status === 201 || res.status === 204) {
						closeModal();
						showToast('Renamed to "' + nextName + '"', false);
						await refreshOverview();
					} else {
						errEl.textContent = res.status === 412
							? 'An item with that name already exists.'
							: 'Could not rename item (HTTP ' + res.status + ').';
						errEl.hidden = false;
						submitBtn.disabled = false;
						submitBtn.textContent = 'Save';
					}
				} catch (err) {
					errEl.textContent = 'Network error while renaming.';
					errEl.hidden = false;
					submitBtn.disabled = false;
					submitBtn.textContent = 'Save';
				}
			});
		}

		function openDeleteConfirmModal(item) {
			modalHost.hidden = false;
			modalHost.innerHTML =
				'<div class="osc-modal" role="dialog" aria-modal="true" aria-labelledby="osc-del-title">' +
				'<div class="osc-modal__header">' +
				'<h3 id="osc-del-title">Move to Trash</h3>' +
				'<button type="button" class="osc-modal__close" aria-label="Close">&times;</button>' +
				'</div>' +
				'<div class="osc-modal__body">' +
				'<p class="osc-modal__text">Move <strong>' + escapeHtml(item.name) + '</strong> to Trash? You can restore it anytime from Trash.</p>' +
				'<div class="osc-modal__actions">' +
				'<button type="button" class="osc-btn osc-btn--secondary" data-close-modal>Cancel</button>' +
				'<button type="button" class="osc-btn osc-btn--danger" id="osc-confirm-delete">Move to Trash</button>' +
				'</div>' +
				'</div>' +
				'</div>';

			modalHost.querySelector('.osc-modal__close').addEventListener('click', closeModal);
			modalHost.querySelector('[data-close-modal]').addEventListener('click', closeModal);
			const delBtn = modalHost.querySelector('#osc-confirm-delete');
			delBtn.addEventListener('click', async () => {
				delBtn.disabled = true;
				delBtn.textContent = 'Moving\u2026';
				try {
					const res = await fetch(item.davUrl, {
						method: 'DELETE',
						headers: { requesttoken: getRequestToken() },
						credentials: 'same-origin',
					});
					if (res.ok || res.status === 204) {
						closeModal();
						showToast('Moved "' + item.name + '" to Trash', false);
						await refreshOverview();
					} else {
						closeModal();
						showToast('Could not delete "' + item.name + '"', true);
					}
				} catch (err) {
					closeModal();
					showToast('Network error while deleting item', true);
				}
			});
		}

		async function toggleFavoriteItem(item) {
			try {
				const res = await fetch(indexUrl('/apps/dashboard/api/v1/favorite'), {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						Accept: 'application/json',
						requesttoken: getRequestToken(),
					},
					body: JSON.stringify({
						fileId: item.id,
						favorite: !item.favorite,
					}),
					credentials: 'same-origin',
				});
				if (res.ok) {
					showToast(!item.favorite ? 'Added "' + item.name + '" to Favorites' : 'Removed "' + item.name + '" from Favorites', false);
					await refreshOverview();
				} else {
					showToast('Could not update favorite status', true);
				}
			} catch (err) {
				showToast('Could not update favorite status', true);
			}
		}

		function openSharePickerModal() {
			const folders = Array.isArray(state.suggestedFolders) ? state.suggestedFolders : [];
			const files = Array.isArray(state.recentItems) ? state.recentItems : [];
			const seen = new Set();
			const items = [];
			folders.concat(files).forEach((it) => {
				if (it && !seen.has(it.id)) {
					seen.add(it.id);
					items.push(it);
				}
			});

			modalHost.hidden = false;
			modalHost.innerHTML =
				'<div class="osc-modal osc-modal--wide" role="dialog" aria-modal="true" aria-labelledby="osc-share-title">' +
				'<div class="osc-modal__header">' +
				'<h3 id="osc-share-title">Share a File or Folder</h3>' +
				'<button type="button" class="osc-modal__close" aria-label="Close">&times;</button>' +
				'</div>' +
				'<div class="osc-modal__body">' +
				'<p class="osc-modal__subtext">Select an item below to open its sharing &amp; permissions panel.</p>' +
				'<input type="search" class="osc-modal__input" id="osc-share-filter" placeholder="Filter files and folders\u2026" autocomplete="off">' +
				'<div class="osc-share-picker-list" id="osc-share-picker-list"></div>' +
				'<div class="osc-modal__actions osc-modal__actions--between">' +
				'<a class="osc-link-btn" href="' + escapeHtml(state.links?.sharesOverview || indexUrl('/apps/files/shareoverview')) + '">View all shared items</a>' +
				'<button type="button" class="osc-btn osc-btn--secondary" data-close-modal>Close</button>' +
				'</div>' +
				'</div>' +
				'</div>';

			modalHost.querySelector('.osc-modal__close').addEventListener('click', closeModal);
			modalHost.querySelector('[data-close-modal]').addEventListener('click', closeModal);

			const listEl = modalHost.querySelector('#osc-share-picker-list');
			const filterInput = modalHost.querySelector('#osc-share-filter');

			function renderShareRows(q) {
				const term = (q || '').trim().toLowerCase();
				const filtered = items.filter((it) => !term || String(it.name).toLowerCase().includes(term));
				if (filtered.length === 0) {
					listEl.innerHTML = '<div class="osc-empty-inline">No matching files or folders found.</div>';
					return;
				}
				listEl.innerHTML = '';
				filtered.slice(0, 20).forEach((it) => {
					const row = document.createElement('a');
					row.className = 'osc-share-picker-row';
					row.href = it.shareUrl;
					row.innerHTML =
						renderFileKindIcon(it.iconKind) +
						'<span class="osc-share-picker-row__meta">' +
						'<span class="osc-share-picker-row__name">' + escapeHtml(it.name) + '</span>' +
						'<span class="osc-share-picker-row__loc">' + escapeHtml(it.locationLabel) + '</span>' +
						'</span>' +
						'<span class="osc-share-picker-row__cta">Share &rarr;</span>';
					listEl.appendChild(row);
				});
			}

			renderShareRows('');
			filterInput.addEventListener('input', () => renderShareRows(filterInput.value));
			window.setTimeout(() => filterInput.focus(), 20);
		}

		function openSyncModal() {
			const davUrl = window.location.origin + (state.links?.davFilesRoot || '') + '/';
			const syncSettingsUrl = state.links?.syncSettings || indexUrl('/settings/user/sync-clients');
			modalHost.hidden = false;
			modalHost.innerHTML =
				'<div class="osc-modal osc-modal--wide" role="dialog" aria-modal="true" aria-labelledby="osc-sync-title">' +
				'<div class="osc-modal__header">' +
				'<h3 id="osc-sync-title">Sync &amp; WebDAV</h3>' +
				'<button type="button" class="osc-modal__close" aria-label="Close">&times;</button>' +
				'</div>' +
				'<div class="osc-modal__body">' +
				'<p class="osc-modal__subtext">Refresh your Cloud workspace now or connect desktop and mobile sync clients via WebDAV.</p>' +
				'<label class="osc-modal__label" for="osc-webdav-url">WebDAV endpoint</label>' +
				'<div class="osc-copy-row">' +
				'<input type="text" id="osc-webdav-url" class="osc-modal__input" readonly value="' + escapeHtml(davUrl) + '">' +
				'<button type="button" class="osc-btn osc-btn--secondary" id="osc-copy-dav">Copy</button>' +
				'</div>' +
				'<div class="osc-modal__actions osc-modal__actions--between">' +
				'<button type="button" class="osc-btn osc-btn--secondary" id="osc-sync-refresh-now">Sync Workspace Now</button>' +
				'<div class="osc-modal__actions-group">' +
				'<button type="button" class="osc-btn osc-btn--secondary" data-close-modal>Close</button>' +
				'<a class="osc-btn osc-btn--primary" href="' + escapeHtml(syncSettingsUrl) + '">Sync Settings</a>' +
				'</div>' +
				'</div>' +
				'</div>' +
				'</div>';

			modalHost.querySelector('.osc-modal__close').addEventListener('click', closeModal);
			modalHost.querySelector('[data-close-modal]').addEventListener('click', closeModal);
			modalHost.querySelector('#osc-copy-dav').addEventListener('click', async () => {
				try {
					await navigator.clipboard.writeText(davUrl);
					showToast('Copied WebDAV endpoint to clipboard', false);
				} catch (err) {
					const inp = modalHost.querySelector('#osc-webdav-url');
					inp.select();
					document.execCommand('copy');
					showToast('Copied WebDAV endpoint', false);
				}
			});
			const refreshBtn = modalHost.querySelector('#osc-sync-refresh-now');
			refreshBtn.addEventListener('click', async () => {
				refreshBtn.disabled = true;
				refreshBtn.textContent = 'Syncing\u2026';
				const ok = await refreshOverview();
				closeModal();
				showToast(ok ? 'Workspace synchronized with Cloud storage' : 'Could not refresh workspace', !ok);
			});
		}

		function openStorageModal() {
			const s = state.storage || {};
			const cats = s.categories || { files: 0, photos: 0, officestudio: 0, other: 0 };
			const usedText = formatBytes(s.used || 0);
			const totalText = s.total > 0 ? formatBytes(s.total) : null;
			const pct = s.total > 0 ? Math.min(100, Math.max(0, Number(s.relative) || 0)) : 0;
			const pctLabel = s.total > 0
				? (s.used > 0 && pct < 0.1 ? '<0.1%' : pct.toFixed(1) + '%')
				: '';

			const rows = [
				{ label: 'Files', bytes: cats.files || 0, dotClass: 'osc-cat-dot--files', desc: 'Text, media, code, and archives' },
				{ label: 'Photos', bytes: cats.photos || 0, dotClass: 'osc-cat-dot--photos', desc: 'JPEG, PNG, WebP, HEIC, and RAW images' },
				{ label: 'OfficeStudio', bytes: cats.officestudio || 0, dotClass: 'osc-cat-dot--officestudio', desc: 'Docs, Spreadsheet, SlideShows, Design, PDF, and Sign' },
				{ label: 'Other', bytes: cats.other || 0, dotClass: 'osc-cat-dot--other', desc: 'System binaries and miscellaneous storage' },
			];

			modalHost.hidden = false;
			modalHost.innerHTML =
				'<div class="osc-modal osc-modal--wide" role="dialog" aria-modal="true" aria-labelledby="osc-storage-modal-title">' +
				'<div class="osc-modal__header">' +
				'<h3 id="osc-storage-modal-title">Storage Overview</h3>' +
				'<button type="button" class="osc-modal__close" aria-label="Close">&times;</button>' +
				'</div>' +
				'<div class="osc-modal__body">' +
				'<div class="osc-storage-summary-line">' +
				'<div><strong>' + escapeHtml(usedText) + '</strong>' + (totalText ? ' of ' + escapeHtml(totalText) + ' used' : ' used') + '</div>' +
				(pctLabel ? '<span class="osc-storage-pct">' + escapeHtml(pctLabel) + '</span>' : '') +
				'</div>' +
				'<div class="osc-progress-track osc-progress-track--lg"><div class="osc-progress-fill" style="width:' + (s.used > 0 ? Math.max(pct, 1.5) : 0) + '%"></div></div>' +
				'<ul class="osc-storage-modal-cats">' +
				rows.map((r) => (
					'<li>' +
					'<span class="osc-cat-dot ' + r.dotClass + '"></span>' +
					'<span class="osc-storage-modal-cats__info">' +
					'<span class="osc-storage-modal-cats__name">' + escapeHtml(r.label) + '</span>' +
					'<span class="osc-storage-modal-cats__desc">' + escapeHtml(r.desc) + '</span>' +
					'</span>' +
					'<span class="osc-storage-modal-cats__size">' + escapeHtml(formatBytes(r.bytes)) + '</span>' +
					'</li>'
				)).join('') +
				'</ul>' +
				'<div class="osc-modal__actions osc-modal__actions--between">' +
				'<a class="osc-link-btn" href="' + escapeHtml(state.links?.trash || indexUrl('/apps/files/trashbin')) + '">Review Trash</a>' +
				'<div class="osc-modal__actions-group">' +
				'<button type="button" class="osc-btn osc-btn--secondary" data-close-modal>Close</button>' +
				'<a class="osc-btn osc-btn--primary" href="' + escapeHtml(state.links?.myFiles || indexUrl('/apps/files/files')) + '">Open My Files</a>' +
				'</div>' +
				'</div>' +
				'</div>' +
				'</div>';

			modalHost.querySelector('.osc-modal__close').addEventListener('click', closeModal);
			modalHost.querySelector('[data-close-modal]').addEventListener('click', closeModal);
		}

		function openItemContextMenu(triggerBtn, item) {
			closeContextMenu();
			const actions = [
				{
					label: item.type === 'folder' ? 'Open folder' : 'Open',
					action: () => { window.location.href = item.openUrl; },
				},
				{
					label: 'Show in folder',
					action: () => { window.location.href = item.folderUrl; },
				},
			];
			if (item.canShare) {
				actions.push({
					label: 'Share',
					action: () => { window.location.href = item.shareUrl; },
				});
			}
			actions.push({
				label: item.favorite ? 'Remove from favorites' : 'Add to favorites',
				action: () => toggleFavoriteItem(item),
			});
			if (item.type === 'file') {
				actions.push({
					label: 'Download',
					action: () => {
						const a = document.createElement('a');
						a.href = item.davUrl;
						a.download = item.name;
						document.body.appendChild(a);
						a.click();
						a.remove();
					},
				});
			}
			if (item.canUpdate) {
				actions.push({
					label: 'Rename',
					action: () => openRenameModal(item),
				});
			}
			if (item.canDelete) {
				actions.push({
					label: 'Move to trash',
					danger: true,
					action: () => openDeleteConfirmModal(item),
				});
			}

			actions.forEach((entry) => {
				const b = document.createElement('button');
				b.type = 'button';
				b.className = 'osc-context-menu__item' + (entry.danger ? ' is-danger' : '');
				b.setAttribute('role', 'menuitem');
				b.textContent = entry.label;
				b.addEventListener('click', (ev) => {
					ev.stopPropagation();
					closeContextMenu();
					entry.action();
				});
				contextMenu.appendChild(b);
			});

			contextMenu.classList.add('is-open');
			const rect = triggerBtn.getBoundingClientRect();
			const menuW = 196;
			const left = Math.max(8, Math.min(window.innerWidth - menuW - 12, rect.right - menuW));
			const top = (rect.bottom + 240 > window.innerHeight)
				? Math.max(8, rect.top - contextMenu.offsetHeight - 6)
				: rect.bottom + 6;
			contextMenu.style.left = left + 'px';
			contextMenu.style.top = top + 'px';
		}

		function renderSidebar() {
			const links = state.links || {};
			const s = state.storage || {};
			const usedStr = formatBytes(s.used || 0);
			const totalStr = s.total > 0 ? formatBytes(s.total) : null;
			const pct = s.total > 0 ? Math.min(100, Math.max(0, Number(s.relative) || 0)) : 0;
			const barWidth = s.used > 0 ? Math.max(pct, 2) : 0;

			sidebar.innerHTML =
				'<div class="osc-sidebar-top">' +
				'<div class="osc-new-anchor">' +
				'<button type="button" class="osc-new-btn" aria-haspopup="menu" aria-expanded="false">' +
				'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>' +
				'<span>New</span>' +
				'</button>' +
				'<div class="osc-new-menu" role="menu">' +
				'<button type="button" class="osc-new-menu__item" data-new-action="new-folder" role="menuitem">' +
				'<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.5 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5V5.5Z"/><path d="M10 8.5v4.5M7.75 10.75h4.5"/></svg>' +
				'<span>New folder</span>' +
				'</button>' +
				'<div class="osc-new-menu__sep" role="separator"></div>' +
				'<button type="button" class="osc-new-menu__item" data-new-action="upload-files" role="menuitem">' +
				'<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13V4m0 0L6.5 7.5M10 4l3.5 3.5"/><path d="M3.5 13.5v2a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-2"/></svg>' +
				'<span>File upload</span>' +
				'</button>' +
				'<button type="button" class="osc-new-menu__item" data-new-action="upload-folder" role="menuitem">' +
				'<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.5 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5V5.5Z"/><path d="M10 13V8.5m0 0-2 2m2-2 2 2"/></svg>' +
				'<span>Folder upload</span>' +
				'</button>' +
				'</div>' +
				'</div>' +
				'<ul class="osc-nav-list">' +
				'<li><a href="' + escapeHtml(links.home || indexUrl('/apps/dashboard/')) + '" class="osc-nav-item is-active" aria-current="page">' +
				'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.3 3.5 10.4a1 1 0 0 0 .64 1.77H6v7.33A1.5 1.5 0 0 0 7.5 21h3.2v-5.5h2.6V21h3.2a1.5 1.5 0 0 0 1.5-1.5v-7.33h1.86a1 1 0 0 0 .64-1.77L12 3.3Z"/></svg>' +
				'<span>Home</span></a></li>' +
				'<li><a href="' + escapeHtml(links.myFiles || indexUrl('/apps/files/files')) + '" class="osc-nav-item">' +
				'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5A2 2 0 0 1 5 4.5h4.2l2 2.2H19a2 2 0 0 1 2 2v8.8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6.5Z"/></svg>' +
				'<span>My Files</span></a></li>' +
				'<li><a href="' + escapeHtml(links.sharedWithMe || indexUrl('/apps/files/sharingin')) + '" class="osc-nav-item">' +
				'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.3"/><path d="M15.5 19a4.2 4.2 0 0 1 5-3.8"/></svg>' +
				'<span>Shared with me</span></a></li>' +
				'<li><a href="' + escapeHtml(links.recent || indexUrl('/apps/files/recent')) + '" class="osc-nav-item">' +
				'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>' +
				'<span>Recent</span></a></li>' +
				'<li><a href="' + escapeHtml(links.favorites || indexUrl('/apps/files/favorites')) + '" class="osc-nav-item">' +
				'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.6 2.6 5.3 5.9.85-4.25 4.14 1 5.86L12 17l-5.25 2.75 1-5.86L3.5 9.75l5.9-.85L12 3.6Z"/></svg>' +
				'<span>Favorites</span></a></li>' +
				'<li><a href="' + escapeHtml(links.trash || indexUrl('/apps/files/trashbin')) + '" class="osc-nav-item">' +
				'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.8A1.3 1.3 0 0 1 10.8 3.5h2.4a1.3 1.3 0 0 1 1.3 1.3V7M6.5 7l.8 12a1.7 1.7 0 0 0 1.7 1.5h6a1.7 1.7 0 0 0 1.7-1.5l.8-12M10 11v5.5M14 11v5.5"/></svg>' +
				'<span>Trash</span></a></li>' +
				'<li><button type="button" class="osc-nav-item osc-nav-item--btn" id="osc-nav-storage">' +
				'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 18.5h9.8a4.2 4.2 0 0 0 .6-8.35A5.8 5.8 0 0 0 6.6 8.9 4.5 4.5 0 0 0 7.5 18.5Z"/></svg>' +
				'<span>Storage</span></button></li>' +
				'</ul>' +
				'<div class="osc-drive-storage-summary">' +
				'<div class="osc-drive-storage-bar"><div class="osc-drive-storage-bar__fill" style="width:' + barWidth + '%"></div></div>' +
				'<div class="osc-drive-storage-text">' + escapeHtml(usedStr) + (totalStr ? ' of ' + escapeHtml(totalStr) + ' used' : ' used') + '</div>' +
				'<button type="button" class="osc-drive-storage-btn" id="osc-manage-storage-btn">Manage storage</button>' +
				'</div>' +
				'</div>';

			const newBtn = sidebar.querySelector('.osc-new-btn');
			const newMenu = sidebar.querySelector('.osc-new-menu');
			newBtn.addEventListener('click', (e) => {
				e.stopPropagation();
				const willOpen = !newMenu.classList.contains('is-open');
				closeContextMenu();
				newMenu.classList.toggle('is-open', willOpen);
				newBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
			});
			newMenu.addEventListener('click', (e) => e.stopPropagation());

			sidebar.querySelectorAll('[data-new-action]').forEach((actionBtn) => {
				actionBtn.addEventListener('click', () => {
					const act = actionBtn.getAttribute('data-new-action');
					closeNewDropdown();
					closeMobileSidebar();
					if (act === 'upload-files') {
						fileInput.click();
					} else if (act === 'upload-folder') {
						folderInput.click();
					} else if (act === 'new-folder') {
						openNewFolderModal();
					}
				});
			});

			sidebar.querySelector('#osc-nav-storage').addEventListener('click', () => {
				closeMobileSidebar();
				openStorageModal();
			});
			sidebar.querySelector('#osc-manage-storage-btn').addEventListener('click', () => {
				closeMobileSidebar();
				openStorageModal();
			});
		}

		function renderUploadBanner() {
			const banner = document.getElementById('osc-upload-banner');
			if (!banner) {
				return;
			}
			if (uploadingCount > 0) {
				banner.hidden = false;
				banner.textContent = 'Uploading ' + uploadingCount + (uploadingCount === 1 ? ' item\u2026' : ' items\u2026');
			} else {
				banner.hidden = true;
			}
		}

		function renderMain() {
			const folders = Array.isArray(state.suggestedFolders) ? state.suggestedFolders.slice(0, 4) : [];
			const recent = Array.isArray(state.recentItems) ? state.recentItems.slice(0, 20) : [];
			const ownerInitial = (getCurrentDisplayName().trim().charAt(0) || 'A').toUpperCase();

			main.innerHTML = '';

			const headerWrap = document.createElement('div');
			headerWrap.className = 'osc-dash-header';
			headerWrap.innerHTML =
				'<div class="osc-dash-header__row">' +
				'<button type="button" class="osc-mobile-nav-btn" id="osc-mobile-nav-btn" aria-label="Open Cloud navigation">' +
				'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
				'</button>' +
				'<h2 class="osc-welcome-title">Welcome to OfficeStudio Cloud</h2>' +
				'</div>' +
				'<div id="osc-upload-banner" class="osc-upload-banner" hidden></div>';
			main.appendChild(headerWrap);

			headerWrap.querySelector('#osc-mobile-nav-btn').addEventListener('click', (e) => {
				e.stopPropagation();
				shell.classList.toggle('is-sidebar-open');
			});

			const body = document.createElement('div');
			body.className = 'osc-dash-body';

			// Suggested folders section
			const suggestedSec = document.createElement('section');
			suggestedSec.className = 'osc-section osc-section--folders';
			suggestedSec.innerHTML =
				'<div class="osc-section__header">' +
				'<button type="button" class="osc-section__toggle" id="osc-toggle-folders" aria-expanded="' + (!suggestedCollapsed ? 'true' : 'false') + '">' +
				'<svg class="osc-section__chevron' + (suggestedCollapsed ? ' is-collapsed' : '') + '" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.5 7.5 4.5 4.5 4.5-4.5"/></svg>' +
				'<span>Suggested folders</span>' +
				'</button>' +
				'</div>';

			if (!suggestedCollapsed) {
				if (folders.length === 0) {
					const emptyFolders = document.createElement('div');
					emptyFolders.className = 'osc-folders-empty';
					emptyFolders.innerHTML =
						'<span class="osc-folders-empty__label">' +
						'<svg width="20" height="17" viewBox="0 0 24 20" fill="currentColor" aria-hidden="true"><path d="M2.2 3.2A2.2 2.2 0 0 1 4.4 1h4.8c.58 0 1.14.24 1.54.67l1.36 1.48c.2.22.48.35.78.35h6.72a2.2 2.2 0 0 1 2.2 2.2v11.1a2.2 2.2 0 0 1-2.2 2.2H4.4a2.2 2.2 0 0 1-2.2-2.2V3.2Z"/></svg>' +
						'<span>No folders in your workspace yet.</span>' +
						'</span>' +
						'<button type="button" class="osc-link-btn" id="osc-empty-create-folder">+ New folder</button>';
					emptyFolders.querySelector('#osc-empty-create-folder').addEventListener('click', openNewFolderModal);
					suggestedSec.appendChild(emptyFolders);
				} else {
					const grid = document.createElement('div');
					grid.className = 'osc-suggested-grid';
					folders.forEach((folder) => {
						const card = document.createElement('div');
						card.className = 'osc-folder-card';
						card.innerHTML =
							'<a class="osc-folder-card__link" href="' + escapeHtml(folder.openUrl) + '">' +
							renderFolderCardIcon(Boolean(folder.isSharedWithMe)) +
							'<span class="osc-folder-card__meta">' +
							'<span class="osc-folder-card__name">' + escapeHtml(folder.name) + '</span>' +
							'<span class="osc-folder-card__sub">' + escapeHtml(folder.suggestedSubtitle) + '</span>' +
							'</span>' +
							'</a>' +
							'<button type="button" class="osc-kebab-btn" aria-label="Folder actions for ' + escapeHtml(folder.name) + '" aria-haspopup="menu">' +
							'<svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="10" cy="4.5" r="1.45"/><circle cx="10" cy="10" r="1.45"/><circle cx="10" cy="15.5" r="1.45"/></svg>' +
							'</button>';

						const kebab = card.querySelector('.osc-kebab-btn');
						kebab.addEventListener('click', (ev) => {
							ev.preventDefault();
							ev.stopPropagation();
							openItemContextMenu(kebab, folder);
						});
						grid.appendChild(card);
					});
					suggestedSec.appendChild(grid);
				}
			}

			suggestedSec.querySelector('#osc-toggle-folders').addEventListener('click', () => {
				suggestedCollapsed = !suggestedCollapsed;
				window.localStorage.setItem(FOLDERS_COLLAPSED_KEY, suggestedCollapsed ? '1' : '0');
				renderMain();
			});
			body.appendChild(suggestedSec);

			// Recent files section
			const recentSec = document.createElement('section');
			recentSec.className = 'osc-section osc-section--recent';
			recentSec.innerHTML =
				'<div class="osc-section__header">' +
				'<button type="button" class="osc-section__toggle" id="osc-toggle-recent" aria-expanded="' + (!recentCollapsed ? 'true' : 'false') + '">' +
				'<svg class="osc-section__chevron' + (recentCollapsed ? ' is-collapsed' : '') + '" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.5 7.5 4.5 4.5 4.5-4.5"/></svg>' +
				'<span>Recent files</span>' +
				'</button>' +
				'</div>';

			recentSec.querySelector('#osc-toggle-recent').addEventListener('click', () => {
				recentCollapsed = !recentCollapsed;
				window.localStorage.setItem(RECENT_COLLAPSED_KEY, recentCollapsed ? '1' : '0');
				renderMain();
			});

			if (!recentCollapsed) {
				if (recent.length === 0) {
					const emptyEl = document.createElement('div');
					emptyEl.className = 'osc-recent-empty';
					emptyEl.innerHTML =
						'<p>No recent files in your Cloud workspace yet.</p>' +
						'<button type="button" class="osc-btn osc-btn--primary" id="osc-empty-upload">Upload Files</button>';
					emptyEl.querySelector('#osc-empty-upload').addEventListener('click', () => fileInput.click());
					recentSec.appendChild(emptyEl);
				} else {
					const tableWrap = document.createElement('div');
					tableWrap.className = 'osc-recent-table-wrap';
					const table = document.createElement('table');
					table.className = 'osc-recent-table';
					table.innerHTML =
						'<thead><tr>' +
						'<th scope="col" class="osc-col-name">Name</th>' +
						'<th scope="col" class="osc-col-reason">Reason suggested</th>' +
						'<th scope="col" class="osc-col-owner">Owner</th>' +
						'<th scope="col" class="osc-col-actions"><span class="hidden-visually">Actions</span></th>' +
						'</tr></thead>';

					const tbody = document.createElement('tbody');
					recent.forEach((item) => {
						const tr = document.createElement('tr');
						tr.className = 'osc-recent-row';
						const badgeInitial = item.isOwnedByMe
							? ownerInitial
							: String(item.ownerDisplayName || 'U').trim().charAt(0).toUpperCase();
						const color = ownerAvatarColor(item.ownerId || item.ownerDisplayName);
						const avatarUrl = indexUrl('/avatar/' + encodeURIComponent(item.ownerId || getCurrentUserId()) + '/32');

						const sharedGlyph = item.isSharedWithMe
							? '<svg class="osc-shared-inline-icon" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-label="Shared"><path d="M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11Zm6.8.4a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM9 13c-2.9 0-5.5 1.45-5.5 3.6V18h11v-1.4C14.5 14.45 11.9 13 9 13Zm6.8.6c-.55 0-1.12.08-1.66.22 1 .76 1.66 1.77 1.66 2.98V18h4.7v-1.1c0-1.86-2.2-3.3-4.7-3.3Z"/></svg>'
							: '';

						tr.innerHTML =
							'<td class="osc-col-name">' +
							'<a class="osc-recent-name-link" href="' + escapeHtml(item.openUrl) + '">' +
							renderFileKindIcon(item.iconKind) +
							'<span class="osc-recent-name-text">' + escapeHtml(item.name) + '</span>' +
							sharedGlyph +
							(item.favorite ? '<span class="osc-fav-star" title="Favorite" aria-label="Favorite">&#9733;</span>' : '') +
							'</a>' +
							'</td>' +
							'<td class="osc-col-reason">' + escapeHtml(formatActivityReason(item)) + '</td>' +
							'<td class="osc-col-owner">' +
							'<span class="osc-owner-cell">' +
							'<span class="osc-owner-avatar" style="background-color:' + color.bg + ';color:' + color.fg + '" aria-hidden="true">' +
							'<img src="' + escapeHtml(avatarUrl) + '" alt="" width="22" height="22" loading="lazy">' +
							'<span>' + escapeHtml(badgeInitial) + '</span>' +
							'</span>' +
							'<span class="osc-owner-name">' + escapeHtml(item.ownerDisplayName) + '</span>' +
							'</span>' +
							'</td>' +
							'<td class="osc-col-actions">' +
							'<button type="button" class="osc-kebab-btn" aria-label="Actions for ' + escapeHtml(item.name) + '" aria-haspopup="menu">' +
							'<svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="10" cy="4.5" r="1.45"/><circle cx="10" cy="10" r="1.45"/><circle cx="10" cy="15.5" r="1.45"/></svg>' +
							'</button>' +
							'</td>';

						const avatarImg = tr.querySelector('.osc-owner-avatar img');
						if (avatarImg) {
							avatarImg.addEventListener('error', () => {
								avatarImg.remove();
							});
						}

						const kebab = tr.querySelector('.osc-kebab-btn');
						kebab.addEventListener('click', (ev) => {
							ev.preventDefault();
							ev.stopPropagation();
							openItemContextMenu(kebab, item);
						});
						tbody.appendChild(tr);
					});
					table.appendChild(tbody);
					tableWrap.appendChild(table);
					recentSec.appendChild(tableWrap);
				}
			}

			body.appendChild(recentSec);
			main.appendChild(body);
			renderUploadBanner();
		}

		function renderRail() {
			const s = state.storage || {};
			const cats = s.categories || { files: 0, photos: 0, officestudio: 0, other: 0 };
			const usedStr = formatBytes(s.used || 0);
			const totalStr = s.total > 0 ? formatBytes(s.total) : null;
			const pct = s.total > 0 ? Math.min(100, Math.max(0, Number(s.relative) || 0)) : 0;
			const pctText = s.total > 0
				? (s.used > 0 && pct < 0.1 ? '<0.1%' : pct.toFixed(1) + '%')
				: '';
			const barWidth = s.used > 0 ? Math.max(pct, 2) : 0;

			rail.innerHTML =
				'<section class="osc-rail-card osc-storage-card" aria-labelledby="osc-storage-heading">' +
				'<h3 id="osc-storage-heading" class="osc-rail-card__title">' +
				'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
				'<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/>' +
				'<path d="M4.5 5.5v6.5c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3V5.5"/>' +
				'<path d="M4.5 12v6.5c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3V12"/>' +
				'</svg>' +
				'<span>Storage Overview</span>' +
				'</h3>' +
				'<div class="osc-storage-card__headline">' +
				'<div class="osc-storage-card__used">' +
				'<strong>' + escapeHtml(usedStr) + '</strong>' +
				(totalStr ? ' <span>of ' + escapeHtml(totalStr) + ' used</span>' : ' <span>used</span>') +
				'</div>' +
				(pctText ? '<div class="osc-storage-card__pct">' + escapeHtml(pctText) + '</div>' : '') +
				'</div>' +
				'<div class="osc-progress-track osc-progress-track--lg" role="progressbar" aria-valuenow="' + Math.round(pct) + '" aria-valuemin="0" aria-valuemax="100">' +
				'<div class="osc-progress-fill" style="width:' + barWidth + '%"></div>' +
				'</div>' +
				'<ul class="osc-storage-cats">' +
				'<li><span class="osc-cat-label"><span class="osc-cat-dot osc-cat-dot--files"></span><span>Files</span></span><span class="osc-cat-value">' + escapeHtml(formatBytes(cats.files || 0)) + '</span></li>' +
				'<li><span class="osc-cat-label"><span class="osc-cat-dot osc-cat-dot--photos"></span><span>Photos</span></span><span class="osc-cat-value">' + escapeHtml(formatBytes(cats.photos || 0)) + '</span></li>' +
				'<li><span class="osc-cat-label"><span class="osc-cat-dot osc-cat-dot--officestudio"></span><span>OfficeStudio</span></span><span class="osc-cat-value">' + escapeHtml(formatBytes(cats.officestudio || 0)) + '</span></li>' +
				'<li><span class="osc-cat-label"><span class="osc-cat-dot osc-cat-dot--other"></span><span>Other</span></span><span class="osc-cat-value">' + escapeHtml(formatBytes(cats.other || 0)) + '</span></li>' +
				'</ul>' +
				'</section>' +
				'<section class="osc-rail-card osc-quick-actions-card" aria-labelledby="osc-qa-heading">' +
				'<h3 id="osc-qa-heading" class="osc-rail-card__title">' +
				'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
				'<path d="M13 2.5 4.5 13.5h6.7l-1.2 8 8.5-11h-6.7l1.2-8Z"/>' +
				'</svg>' +
				'<span>Quick Actions</span>' +
				'</h3>' +
				'<div class="osc-qa-grid">' +
				'<button type="button" class="osc-qa-tile" data-qa="upload">' +
				'<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
				'<path d="M14 18.5V6.5m0 0-4.5 4.5M14 6.5l4.5 4.5"/>' +
				'<path d="M5.5 18.5v2.2a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-2.2"/>' +
				'</svg>' +
				'<span>Upload Files</span>' +
				'</button>' +
				'<button type="button" class="osc-qa-tile" data-qa="new-folder">' +
				'<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
				'<path d="M4 7.5A2.2 2.2 0 0 1 6.2 5.3h4.5l2.1 2.3h8.7a2.2 2.2 0 0 1 2.2 2.2v9.7a2.2 2.2 0 0 1-2.2 2.2H6.2A2.2 2.2 0 0 1 4 19.5v-12Z"/>' +
				'<circle cx="19.5" cy="18.5" r="4.2" fill="#FAFDFE" stroke="currentColor" stroke-width="1.85"/>' +
				'<path d="M19.5 16.6v3.8M17.6 18.5h3.8" stroke-width="1.85"/>' +
				'</svg>' +
				'<span>New Folder</span>' +
				'</button>' +
				'<button type="button" class="osc-qa-tile" data-qa="share">' +
				'<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
				'<circle cx="11" cy="10" r="3.6"/>' +
				'<path d="M4.5 21.5a6.5 6.5 0 0 1 13 0"/>' +
				'<path d="M21 11v6M18 14h6"/>' +
				'</svg>' +
				'<span>Share</span>' +
				'</button>' +
				'<button type="button" class="osc-qa-tile" data-qa="sync">' +
				'<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
				'<path d="M21.5 11A8 8 0 0 0 7.6 9.3"/>' +
				'<path d="M7 5.8v3.8h3.8"/>' +
				'<path d="M6.5 17a8 8 0 0 0 13.9 1.7"/>' +
				'<path d="M21 22.2v-3.8h-3.8"/>' +
				'</svg>' +
				'<span>Sync</span>' +
				'</button>' +
				'</div>' +
				'</section>';

			rail.querySelectorAll('[data-qa]').forEach((tile) => {
				tile.addEventListener('click', () => {
					const qa = tile.getAttribute('data-qa');
					if (qa === 'upload') {
						fileInput.click();
					} else if (qa === 'new-folder') {
						openNewFolderModal();
					} else if (qa === 'share') {
						openSharePickerModal();
					} else if (qa === 'sync') {
						openSyncModal();
					}
				});
			});
		}

		function renderAll() {
			renderSidebar();
			renderMain();
			renderRail();
		}

		mobileBackdrop.addEventListener('click', closeMobileSidebar);
		modalHost.addEventListener('click', (e) => {
			if (e.target === modalHost) {
				closeModal();
			}
		});

		document.addEventListener('click', () => {
			closeContextMenu();
			closeNewDropdown();
		});
		document.addEventListener('keydown', (e) => {
			if (e.key === 'Escape') {
				closeContextMenu();
				closeNewDropdown();
				closeMobileSidebar();
				closeModal();
			}
		});

		renderAll();
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initDashboard);
	} else {
		initDashboard();
	}
})();
