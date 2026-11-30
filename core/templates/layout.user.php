<?php
/**
 * SPDX-FileCopyrightText: 2016-2024 Nextcloud GmbH and Nextcloud contributors
 * SPDX-FileCopyrightText: 2011-2016 ownCloud, Inc.
 * SPDX-License-Identifier: AGPL-3.0-only
 */

/**
 * @var \OC_Defaults $theme
 * @var array $_
 */

$getUserAvatar = static function (int $size) use ($_): string {
	return \OCP\Server::get(\OCP\IURLGenerator::class)->linkToRoute('core.avatar.getAvatar', [
		'userId' => $_['user_uid'],
		'size' => $size,
		'v' => $_['userAvatarVersion']
	]);
}

?><!DOCTYPE html>
<html class="ng-csp" data-placeholder-focus="false" lang="<?php p($_['language']); ?>" data-locale="<?php p($_['locale']); ?>" translate="no" >
	<head data-user="<?php p($_['user_uid']); ?>" data-user-displayname="<?php p($_['user_displayname']); ?>" data-requesttoken="<?php p($_['requesttoken']); ?>">
		<meta charset="utf-8">
		<title>
			<?php
				p(!empty($_['pageTitle']) && (empty($_['application']) || $_['pageTitle'] !== $_['application']) ? $_['pageTitle'] . ' - ' : '');
p(!empty($_['application']) ? $_['application'] . ' - ' : '');
p($theme->getTitle());
?>
		</title>
		<meta name="csp-nonce" nonce="<?php p($_['cspNonce']); /* Do not pass into "content" to prevent exfiltration */ ?>">
		<meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0<?php if (isset($_['viewport_maximum_scale'])) {
			p(', maximum-scale=' . $_['viewport_maximum_scale']);
		} ?>">

		<?php if ($theme->getiTunesAppId() !== '') { ?>
		<meta name="apple-itunes-app" content="app-id=<?php p($theme->getiTunesAppId()); ?>">
		<?php } ?>
		<meta name="apple-mobile-web-app-capable" content="yes">
		<meta name="apple-mobile-web-app-status-bar-style" content="black">
		<meta name="apple-mobile-web-app-title" content="<?php p((!empty($_['application']) && $_['appid'] !== 'files')? $_['application']:$theme->getTitle()); ?>">
		<meta name="mobile-web-app-capable" content="yes">
		<meta name="theme-color" content="<?php p($theme->getColorPrimary()); ?>">
		<link rel="icon" href="<?php print_unescaped(image_path($_['appid'], 'favicon.ico')); /* IE11+ supports png */ ?>">
		<link rel="apple-touch-icon" href="<?php print_unescaped(image_path($_['appid'], 'favicon-touch.png')); ?>">
		<link rel="mask-icon" sizes="any" href="<?php print_unescaped(image_path($_['appid'], 'favicon-mask.svg')); ?>" color="<?php p($theme->getColorPrimary()); ?>">
		<link rel="manifest" href="<?php print_unescaped(image_path($_['appid'], 'manifest.json')); ?>" crossorigin="use-credentials">
		<?php emit_css_loading_tags($_); ?>
		<?php emit_script_loading_tags($_); ?>
		<?php print_unescaped($_['headers']); ?>
	</head>
	<body dir="<?php p($_['direction']); ?>" id="<?php p($_['bodyid']);?>" <?php foreach ($_['enabledThemes'] as $themeId) {
		p("data-theme-$themeId ");
	}?> data-themes=<?php p(join(',', $_['enabledThemes'])) ?>>
		<?php include 'layout.noscript.warning.php'; ?>
		<?php include 'layout.initial-state.php'; ?>

		<div id="skip-actions">
			<?php if ($_['id-app-content'] !== null) { ?><a href="<?php p($_['id-app-content']); ?>" class="button primary skip-navigation skip-content"><?php p($l->t('Skip to main content')); ?></a><?php } ?>
			<?php if ($_['id-app-navigation'] !== null) { ?><a href="<?php p($_['id-app-navigation']); ?>" class="button primary skip-navigation"><?php p($l->t('Skip to navigation of app')); ?></a><?php } ?>
		</div>

		<header id="header">
			<div class="header-start">
				<a href="<?php print_unescaped($_['logoUrl'] ?: link_to('', 'index.php')); ?>"
					aria-label="<?php p($l->t('Go to %s', [$_['logoUrl'] ?: $_['defaultAppName']])); ?>"
					id="nextcloud">
					<div class="logo logo-icon"></div>
				</a>

				<nav id="header-start__appmenu"></nav>
			</div>
			<div class="header-center">
				<div id="unified-search"></div>
			</div>
			<nav class="header-end" aria-label="<?php p($l->t('Notifications, help, settings and profile')); ?>">
				<ul class="header-end__items">
					<li class="header-end__item">
						<div id="notifications"></div>
					</li>
					<li class="header-end__item">
						<a id="osc-header-help"
							class="osc-header-icon-btn"
							href="<?php print_unescaped(\OCP\Server::get(\OCP\IURLGenerator::class)->linkToRoute('settings.Help.help')); ?>"
							title="<?php p($l->t('Help')); ?>"
							aria-label="<?php p($l->t('Help')); ?>">
							<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<circle cx="12" cy="12" r="9.25"/>
								<path d="M9.4 9.3a2.7 2.7 0 0 1 5.1.9c0 1.8-2.5 2.3-2.5 3.8"/>
								<circle cx="12" cy="17.1" r="0.85" fill="currentColor" stroke="none"/>
							</svg>
						</a>
					</li>
					<li class="header-end__item">
						<a id="osc-header-settings"
							class="osc-header-icon-btn"
							href="<?php print_unescaped(\OCP\Server::get(\OCP\IURLGenerator::class)->linkToRoute('settings.PersonalSettings.index')); ?>"
							title="<?php p($l->t('Settings')); ?>"
							aria-label="<?php p($l->t('Settings')); ?>">
							<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<circle cx="12" cy="12" r="3.1"/>
								<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>
							</svg>
						</a>
					</li>
					<li class="header-end__item">
						<button type="button"
							id="osc-header-launcher"
							class="osc-header-icon-btn"
							title="<?php p($l->t('Applications')); ?>"
							aria-label="<?php p($l->t('Open applications launcher')); ?>"
							aria-haspopup="menu"
							aria-expanded="false">
							<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
								<circle cx="5.5" cy="5.5" r="1.9"/><circle cx="12" cy="5.5" r="1.9"/><circle cx="18.5" cy="5.5" r="1.9"/>
								<circle cx="5.5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="18.5" cy="12" r="1.9"/>
								<circle cx="5.5" cy="18.5" r="1.9"/><circle cx="12" cy="18.5" r="1.9"/><circle cx="18.5" cy="18.5" r="1.9"/>
							</svg>
						</button>
					</li>
					<li class="header-end__item osc-contacts-slot">
						<div id="contactsmenu"></div>
					</li>
					<li class="header-end__item osc-header-divider" aria-hidden="true"></li>
					<li class="header-end__item">
						<div id="user-menu"></div>
					</li>
				</ul>
			</nav>
		</header>

		<aside id="os-sidebar" class="os-sidebar" aria-label="<?php p($l->t('OfficeStudio Navigation')); ?>">
			<nav id="os-nav-main" class="os-nav os-nav-main" aria-label="<?php p($l->t('OfficeStudio Applications')); ?>">
				<button type="button" class="os-nav-item" data-os-app="mail">
					<span class="os-nav-icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('Mail')); ?></span>
				</button>
				<button type="button" class="os-nav-item" data-os-app="docs">
					<span class="os-nav-icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('Docs')); ?></span>
				</button>
				<button type="button" class="os-nav-item" data-os-app="spreadsheet">
					<span class="os-nav-icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16A34A" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="10" y1="10" x2="10" y2="20"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('Spreadsheet')); ?></span>
				</button>
				<button type="button" class="os-nav-item" data-os-app="slideshows">
					<span class="os-nav-icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EA580C" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><line x1="12" y1="17" x2="12" y2="21"/><line x1="8" y1="21" x2="16" y2="21"/><polyline points="7 12 10 9 13 11 17 7"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('SlideShows')); ?></span>
				</button>
				<button type="button" class="os-nav-item" data-os-app="design">
					<span class="os-nav-icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="6" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><circle cx="17.5" cy="17" r="2.5"/><line x1="10.7" y1="8.2" x2="7.7" y2="14.7"/><line x1="13.3" y1="8.2" x2="16.3" y2="14.7"/><line x1="9" y1="17" x2="15" y2="17"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('Design')); ?></span>
				</button>
				<button type="button" class="os-nav-item" data-os-app="pdf">
					<span class="os-nav-icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#DC2626" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 17l3-6 3 6"/><line x1="10" y1="15" x2="14" y2="15"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('PDF')); ?></span>
				</button>
				<button type="button" class="os-nav-item" data-os-app="sign">
					<span class="os-nav-icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#374151" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17c3-4 5-9 6-9s-1 9 2 9c2 0 3-4 4-4s1 4 3 4c1.5 0 2.5-1 3-2"/><line x1="3" y1="20" x2="21" y2="20"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('Sign')); ?></span>
				</button>
				<button type="button" class="os-nav-item" data-os-app="chat">
					<span class="os-nav-icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4F46E5" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="14" height="12" rx="2"/><polygon points="16 10 22 7 22 17 16 14 16 10"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('Chat')); ?></span>
				</button>
				<a href="<?php print_unescaped(\OCP\Server::get(\OCP\IURLGenerator::class)->linkToRoute('dashboard.dashboard.index')); ?>"
					class="os-nav-item is-active"
					data-os-app="cloud"
					aria-current="page">
					<span class="os-nav-icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284C7" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('Cloud')); ?></span>
				</a>
				<button type="button" class="os-nav-item" data-os-app="ai">
					<span class="os-nav-icon" aria-hidden="true">
						<svg class="os-sparkle-svg os-sparkle-nav" width="18" height="18" viewBox="0 0 64 64" fill="#F50B0B"><path class="os-sparkle-star os-star-lg" d="M24 15 C25.6 30.5 30.5 36.4 45 38 C30.5 39.6 25.6 45.5 24 61 C22.4 45.5 17.5 39.6 3 38 C17.5 36.4 22.4 30.5 24 15 Z"/><path class="os-sparkle-star os-star-sm" d="M47 4 C48.1 12.6 50.4 14.9 59 16 C50.4 17.1 48.1 19.4 47 28 C45.9 19.4 43.6 17.1 35 16 C43.6 14.9 45.9 12.6 47 4 Z"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('AI Assistant')); ?></span>
				</button>
			</nav>
			<div class="os-nav-separator" role="separator"></div>
			<nav id="os-nav-footer" class="os-nav os-nav-footer" aria-label="<?php p($l->t('Settings')); ?>">
				<a href="<?php print_unescaped(\OCP\Server::get(\OCP\IURLGenerator::class)->linkToRoute('settings.PersonalSettings.index')); ?>"
					class="os-nav-item"
					data-os-app="settings">
					<span class="os-nav-icon" aria-hidden="true">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4B5563" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
					</span>
					<span class="os-nav-label"><?php p($l->t('Settings')); ?></span>
				</a>
			</nav>
		</aside>

		<div id="content" class="app-<?php p($_['appid']) ?>">
			<h1 class="hidden-visually" id="page-heading-level-1">
				<?php p((!empty($_['application']) && !empty($_['pageTitle']) && $_['application'] !== $_['pageTitle'])
					? $_['application'] . ': ' . $_['pageTitle']
					: (!empty($_['pageTitle']) ? $_['pageTitle'] : $theme->getName())
				); ?>
			</h1>
			<?php print_unescaped($_['content']); ?>
		</div>
		<div id="profiler-toolbar"></div>
	</body>
</html>
