<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 OfficeStudio Cloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Dashboard\Service;

use OCP\Constants;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\Files\File;
use OCP\Files\Folder;
use OCP\Files\IRootFolder;
use OCP\Files\Node;
use OCP\Files\Storage\ISharedStorage;
use OCP\IConfig;
use OCP\IDBConnection;
use OCP\ITagManager;
use OCP\IURLGenerator;
use OCP\IUserManager;
use Psr\Log\LoggerInterface;
use Throwable;

class WorkspaceOverviewService {
	public const CATEGORY_FILES = 'files';
	public const CATEGORY_PHOTOS = 'photos';
	public const CATEGORY_OFFICESTUDIO = 'officestudio';
	public const CATEGORY_OTHER = 'other';

	private const OFFICESTUDIO_EXTENSIONS = [
		// Docs
		'osdoc' => 'docs',
		'doc' => 'docs',
		'docx' => 'docs',
		'docm' => 'docs',
		'dotx' => 'docs',
		'odt' => 'docs',
		'ott' => 'docs',
		'rtf' => 'docs',
		'pages' => 'docs',
		// Spreadsheet
		'ossheet' => 'spreadsheet',
		'xls' => 'spreadsheet',
		'xlsx' => 'spreadsheet',
		'xlsm' => 'spreadsheet',
		'xltx' => 'spreadsheet',
		'ods' => 'spreadsheet',
		'ots' => 'spreadsheet',
		'numbers' => 'spreadsheet',
		// SlideShows
		'osslide' => 'slideshows',
		'ppt' => 'slideshows',
		'pptx' => 'slideshows',
		'pptm' => 'slideshows',
		'ppsx' => 'slideshows',
		'potx' => 'slideshows',
		'odp' => 'slideshows',
		'otp' => 'slideshows',
		'key' => 'slideshows',
		// Design
		'design' => 'design',
		'osdesign' => 'design',
		'odg' => 'design',
		'otg' => 'design',
		'svg' => 'design',
		'svgz' => 'design',
		'fig' => 'design',
		'sketch' => 'design',
		'ai' => 'design',
		'eps' => 'design',
		'psd' => 'design',
		'xcf' => 'design',
		'cdr' => 'design',
		'afdesign' => 'design',
		// PDF
		'pdf' => 'pdf',
		// Sign
		'ossign' => 'sign',
		'p7s' => 'sign',
		'p7m' => 'sign',
		'sig' => 'sign',
		'asc' => 'sign',
	];

	private const PHOTO_EXTENSIONS = [
		'jpg' => true,
		'jpeg' => true,
		'jpe' => true,
		'png' => true,
		'gif' => true,
		'webp' => true,
		'bmp' => true,
		'dib' => true,
		'tif' => true,
		'tiff' => true,
		'heic' => true,
		'heif' => true,
		'avif' => true,
		'jxl' => true,
		'ico' => true,
		'raw' => true,
		'cr2' => true,
		'cr3' => true,
		'nef' => true,
		'arw' => true,
		'dng' => true,
		'orf' => true,
		'rw2' => true,
	];

	private const GENERAL_FILE_EXTENSIONS = [
		'txt' => true,
		'md' => true,
		'markdown' => true,
		'csv' => true,
		'tsv' => true,
		'json' => true,
		'xml' => true,
		'yaml' => true,
		'yml' => true,
		'toml' => true,
		'ini' => true,
		'conf' => true,
		'log' => true,
		'html' => true,
		'htm' => true,
		'css' => true,
		'scss' => true,
		'js' => true,
		'mjs' => true,
		'ts' => true,
		'tsx' => true,
		'jsx' => true,
		'py' => true,
		'php' => true,
		'rb' => true,
		'go' => true,
		'rs' => true,
		'java' => true,
		'c' => true,
		'cpp' => true,
		'h' => true,
		'cs' => true,
		'sh' => true,
		'ps1' => true,
		'sql' => true,
		'mp4' => true,
		'm4v' => true,
		'mov' => true,
		'mkv' => true,
		'webm' => true,
		'avi' => true,
		'wmv' => true,
		'mp3' => true,
		'wav' => true,
		'flac' => true,
		'm4a' => true,
		'aac' => true,
		'ogg' => true,
		'opus' => true,
		'zip' => true,
		'tar' => true,
		'gz' => true,
		'tgz' => true,
		'bz2' => true,
		'xz' => true,
		'7z' => true,
		'rar' => true,
		'epub' => true,
		'mobi' => true,
	];

	public function __construct(
		private IDBConnection $db,
		private IRootFolder $rootFolder,
		private IUserManager $userManager,
		private IURLGenerator $urlGenerator,
		private IConfig $config,
		private ITagManager $tagManager,
		private LoggerInterface $logger,
	) {
	}

	/**
	 * Classify a single file into exactly one mutually exclusive storage category:
	 * 'files', 'photos', 'officestudio', or 'other'.
	 */
	public static function classifyFileCategory(string $mimetype, string $filename): string {
		$mime = strtolower(trim($mimetype));
		$ext = strtolower(pathinfo($filename, PATHINFO_EXTENSION));

		if (self::detectOfficeStudioApp($mime, $ext) !== null) {
			return self::CATEGORY_OFFICESTUDIO;
		}

		if (str_starts_with($mime, 'image/') || isset(self::PHOTO_EXTENSIONS[$ext])) {
			return self::CATEGORY_PHOTOS;
		}

		if (
			str_starts_with($mime, 'text/')
			|| str_starts_with($mime, 'video/')
			|| str_starts_with($mime, 'audio/')
			|| isset(self::GENERAL_FILE_EXTENSIONS[$ext])
			|| in_array($mime, [
				'application/json',
				'application/ld+json',
				'application/xml',
				'application/xhtml+xml',
				'application/epub+zip',
				'application/zip',
				'application/x-zip-compressed',
				'application/gzip',
				'application/x-gzip',
				'application/x-tar',
				'application/x-7z-compressed',
				'application/vnd.rar',
				'application/x-rar-compressed',
				'application/x-bzip2',
				'application/x-xz',
				'application/javascript',
				'application/typescript',
				'application/sql',
			], true)
		) {
			return self::CATEGORY_FILES;
		}

		return self::CATEGORY_OTHER;
	}

	/**
	 * Return the OfficeStudio application key ('docs', 'spreadsheet', 'slideshows', 'design', 'pdf', 'sign')
	 * for a file when it belongs to an OfficeStudio format, or null otherwise.
	 */
	public static function detectOfficeStudioApp(string $mimetype, string $filenameOrExt): ?string {
		$mime = strtolower(trim($mimetype));
		$ext = str_contains($filenameOrExt, '.')
			? strtolower(pathinfo($filenameOrExt, PATHINFO_EXTENSION))
			: strtolower(trim($filenameOrExt));

		if ($ext !== '' && isset(self::OFFICESTUDIO_EXTENSIONS[$ext])) {
			return self::OFFICESTUDIO_EXTENSIONS[$ext];
		}

		if ($mime === 'application/pdf') {
			return 'pdf';
		}
		if ($mime === 'application/pkcs7-signature' || $mime === 'application/pkcs7-mime') {
			return 'sign';
		}
		if (
			$mime === 'image/svg+xml'
			|| $mime === 'image/vnd.adobe.photoshop'
			|| $mime === 'image/x-xcf'
			|| $mime === 'application/postscript'
			|| str_starts_with($mime, 'application/vnd.oasis.opendocument.graphics')
		) {
			return 'design';
		}
		if (
			$mime === 'application/msword'
			|| $mime === 'application/rtf'
			|| $mime === 'text/rtf'
			|| str_starts_with($mime, 'application/vnd.openxmlformats-officedocument.wordprocessingml')
			|| str_starts_with($mime, 'application/vnd.ms-word')
			|| str_starts_with($mime, 'application/vnd.oasis.opendocument.text')
		) {
			return 'docs';
		}
		if (
			str_starts_with($mime, 'application/vnd.openxmlformats-officedocument.spreadsheetml')
			|| str_starts_with($mime, 'application/vnd.ms-excel')
			|| str_starts_with($mime, 'application/vnd.oasis.opendocument.spreadsheet')
		) {
			return 'spreadsheet';
		}
		if (
			str_starts_with($mime, 'application/vnd.openxmlformats-officedocument.presentationml')
			|| str_starts_with($mime, 'application/vnd.ms-powerpoint')
			|| str_starts_with($mime, 'application/vnd.oasis.opendocument.presentation')
		) {
			return 'slideshows';
		}

		return null;
	}

	/**
	 * Determine UI icon badge type for a file or folder.
	 */
	public static function detectIconKind(bool $isFolder, string $mimetype, string $filename): string {
		if ($isFolder) {
			return 'folder';
		}
		$app = self::detectOfficeStudioApp($mimetype, $filename);
		if ($app !== null) {
			return $app;
		}
		$mime = strtolower(trim($mimetype));
		$ext = strtolower(pathinfo($filename, PATHINFO_EXTENSION));
		if (str_starts_with($mime, 'image/') || isset(self::PHOTO_EXTENSIONS[$ext])) {
			return 'photo';
		}
		if (
			in_array($ext, [
				'json', 'xml', 'yaml', 'yml', 'toml', 'html', 'htm', 'css', 'scss',
				'js', 'mjs', 'ts', 'tsx', 'jsx', 'py', 'php', 'rb', 'go', 'rs',
				'java', 'c', 'cpp', 'h', 'cs', 'sh', 'ps1', 'sql',
			], true)
			|| in_array($mime, [
				'application/json', 'application/ld+json', 'application/xml',
				'application/javascript', 'application/typescript', 'application/sql',
				'text/html', 'text/css', 'text/javascript', 'text/xml',
			], true)
		) {
			return 'code';
		}
		if (str_starts_with($mime, 'video/')) {
			return 'video';
		}
		if (str_starts_with($mime, 'audio/')) {
			return 'audio';
		}
		if (in_array($ext, ['zip', 'tar', 'gz', 'tgz', '7z', 'rar', 'bz2', 'xz'], true)) {
			return 'archive';
		}
		return 'file';
	}

	/**
	 * Build full Dashboard overview payload for the authenticated user.
	 *
	 * @return array<string, mixed>
	 */
	public function getOverview(string $userId): array {
		$storage = $this->getStorageOverview($userId);
		[$suggestedFolders, $recentItems] = $this->getWorkspaceNodes($userId);

		return [
			'storage' => $storage,
			'suggestedFolders' => $suggestedFolders,
			'recentItems' => $recentItems,
			'links' => [
				'home' => $this->urlGenerator->linkToRoute('dashboard.dashboard.index'),
				'myFiles' => $this->urlGenerator->linkToRoute('files.view.indexView', ['view' => 'files']),
				'sharedWithMe' => $this->urlGenerator->linkToRoute('files.view.indexView', ['view' => 'sharingin']),
				'sharesOverview' => $this->urlGenerator->linkToRoute('files.view.indexView', ['view' => 'shareoverview']),
				'recent' => $this->urlGenerator->linkToRoute('files.view.indexView', ['view' => 'recent']),
				'favorites' => $this->urlGenerator->linkToRoute('files.view.indexView', ['view' => 'favorites']),
				'trash' => $this->urlGenerator->linkToRoute('files.view.indexView', ['view' => 'trashbin']),
				'syncSettings' => $this->urlGenerator->linkToRoute('settings.PersonalSettings.index', ['section' => 'sync-clients']),
				'personalSettings' => $this->urlGenerator->linkToRoute('settings.PersonalSettings.index'),
				'davFilesRoot' => $this->urlGenerator->linkTo('', 'remote.php/dav/files/' . rawurlencode($userId)),
			],
		];
	}

	/**
	 * Reuse Nextcloud storage info and compute mutually exclusive category breakdown
	 * across leaf files in the user's home storage without double counting folders.
	 *
	 * @return array<string, mixed>
	 */
	public function getStorageOverview(string $userId): array {
		// Ensure user folder & filesystem are initialized before querying OC_Helper
		try {
			$this->rootFolder->getUserFolder($userId);
			if (\OC\Files\Filesystem::getView() === null) {
				\OC_Util::setupFS($userId);
			}
		} catch (Throwable $e) {
			$this->logger->debug('Could not initialize user folder before storage stats', ['exception' => $e]);
		}

		try {
			$info = \OC_Helper::getStorageInfo('/', null, true, false);
		} catch (Throwable $e) {
			$this->logger->warning('Fallback storage stats due to OC_Helper exception', ['exception' => $e]);
			$info = [
				'used' => 0,
				'free' => 0,
				'total' => 0,
				'quota' => -3,
				'relative' => 0,
			];
		}

		$used = max(0, (int)round((float)($info['used'] ?? 0)));
		$free = (int)round((float)($info['free'] ?? 0));
		$quota = (int)round((float)($info['quota'] ?? -3));
		$total = (int)round((float)($info['total'] ?? 0));
		$relative = (float)($info['relative'] ?? 0.0);

		$categories = $this->computeStorageCategoriesFromCache($userId, $used);
		$categorizedSum = $categories[self::CATEGORY_FILES]
			+ $categories[self::CATEGORY_PHOTOS]
			+ $categories[self::CATEGORY_OFFICESTUDIO]
			+ $categories[self::CATEGORY_OTHER];

		if ($categorizedSum > $used) {
			$used = $categorizedSum;
			if ($total > 0) {
				$relative = round(($used / $total) * 10000) / 100;
			}
		}

		return [
			'used' => $used,
			'free' => $free,
			'total' => $total,
			'quota' => $quota,
			'relative' => $relative,
			'categories' => $categories,
		];
	}

	/**
	 * Query leaf file entries (excluding httpd/unix-directory) in home::<userId> under files/%
	 * and partition byte sizes into mutually exclusive categories.
	 *
	 * @return array{files: int, photos: int, officestudio: int, other: int}
	 */
	public function computeStorageCategoriesFromCache(string $userId, int $reportedUsedBytes): array {
		$totals = [
			self::CATEGORY_FILES => 0,
			self::CATEGORY_PHOTOS => 0,
			self::CATEGORY_OFFICESTUDIO => 0,
			self::CATEGORY_OTHER => 0,
		];

		$storageNumericId = $this->findHomeStorageNumericId($userId);
		if ($storageNumericId === null) {
			if ($reportedUsedBytes > 0) {
				$totals[self::CATEGORY_OTHER] = $reportedUsedBytes;
			}
			return $totals;
		}

		$qb = $this->db->getQueryBuilder();
		$qb->select('fc.name', 'fc.size', 'm.mimetype')
			->from('filecache', 'fc')
			->leftJoin('fc', 'mimetypes', 'm', $qb->expr()->eq('fc.mimetype', 'm.id'))
			->where($qb->expr()->eq('fc.storage', $qb->createNamedParameter($storageNumericId, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->gt('fc.size', $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->like('fc.path', $qb->createNamedParameter('files/%')))
			->andWhere($qb->expr()->orX(
				$qb->expr()->isNull('m.mimetype'),
				$qb->expr()->neq('m.mimetype', $qb->createNamedParameter('httpd/unix-directory')),
			));

		$result = $qb->executeQuery();
		while ($row = $result->fetchAssociative()) {
			$size = max(0, (int)($row['size'] ?? 0));
			if ($size === 0) {
				continue;
			}
			$mimetype = (string)($row['mimetype'] ?? '');
			$name = (string)($row['name'] ?? '');
			$bucket = self::classifyFileCategory($mimetype, $name);
			$totals[$bucket] += $size;
		}
		$result->closeCursor();

		$leafSum = $totals[self::CATEGORY_FILES]
			+ $totals[self::CATEGORY_PHOTOS]
			+ $totals[self::CATEGORY_OFFICESTUDIO]
			+ $totals[self::CATEGORY_OTHER];

		// Reconcile any non-files/ storage overhead included in reportedUsedBytes into 'other'
		if ($reportedUsedBytes > $leafSum) {
			$totals[self::CATEGORY_OTHER] += ($reportedUsedBytes - $leafSum);
		}

		return $totals;
	}

	private function findHomeStorageNumericId(string $userId): ?int {
		$storageId = 'home::' . $userId;
		if (strlen($storageId) > 64) {
			$storageId = md5($storageId);
		}
		$qb = $this->db->getQueryBuilder();
		$qb->select('numeric_id')
			->from('storages')
			->where($qb->expr()->eq('id', $qb->createNamedParameter($storageId)));
		$result = $qb->executeQuery();
		$row = $result->fetchAssociative();
		$result->closeCursor();

		if (!$row || !isset($row['numeric_id'])) {
			return null;
		}
		return (int)$row['numeric_id'];
	}

	/**
	 * Collect suggested folders and recent items (folders + files) accessible to $userId.
	 *
	 * @return array{0: list<array<string, mixed>>, 1: list<array<string, mixed>>}
	 */
	private function getWorkspaceNodes(string $userId): array {
		try {
			$userFolder = $this->rootFolder->getUserFolder($userId);
		} catch (Throwable $e) {
			$this->logger->warning('Unable to open user folder for dashboard overview', ['exception' => $e]);
			return [[], []];
		}

		$showHidden = $this->config->getUserValue($userId, 'files', 'show_hidden', '0') === '1';
		$favoriteIds = $this->getFavoriteFileIds($userId);

		/** @var array<int, Node> $nodesById */
		$nodesById = [];
		$this->collectFolderTreeNodes($userFolder, $nodesById, $showHidden, 0, 3, 350);

		try {
			foreach ($userFolder->getRecent(60) as $recentNode) {
				$id = $recentNode->getId();
				if ($id > 0 && !isset($nodesById[$id]) && $this->shouldIncludeNode($recentNode, $userFolder, $showHidden)) {
					$nodesById[$id] = $recentNode;
				}
			}
		} catch (Throwable $e) {
			$this->logger->debug('getRecent fallback skipped on dashboard', ['exception' => $e]);
		}

		$folderItems = [];
		$fileItems = [];
		/** @var array<string, string> $ownerNameCache */
		$ownerNameCache = [];

		foreach ($nodesById as $node) {
			$formatted = $this->formatWorkspaceNode($node, $userFolder, $userId, $favoriteIds, $ownerNameCache);
			if ($formatted === null) {
				continue;
			}
			if ($formatted['type'] === 'folder') {
				$folderItems[] = $formatted;
			} else {
				$fileItems[] = $formatted;
			}
		}

		// Sort suggested folders: favorites first, shared folders & most recently modified next
		usort($folderItems, static function (array $a, array $b): int {
			if ($a['favorite'] !== $b['favorite']) {
				return $a['favorite'] ? -1 : 1;
			}
			return ($b['mtime'] <=> $a['mtime']) ?: strcasecmp((string)$a['name'], (string)$b['name']);
		});

		// Sort recent files by mtime descending without duplicating folders
		usort($fileItems, static function (array $a, array $b): int {
			return ($b['mtime'] <=> $a['mtime']) ?: strcasecmp((string)$a['name'], (string)$b['name']);
		});

		return [
			array_slice($folderItems, 0, 6),
			array_slice($fileItems, 0, 40),
		];
	}

	/**
	 * @param array<int, Node> $nodesById
	 */
	private function collectFolderTreeNodes(
		Folder $folder,
		array &$nodesById,
		bool $showHidden,
		int $depth,
		int $maxDepth,
		int $maxNodes,
	): void {
		if ($depth > $maxDepth || count($nodesById) >= $maxNodes) {
			return;
		}

		try {
			$listing = $folder->getDirectoryListing();
		} catch (Throwable) {
			return;
		}

		$subfolders = [];
		foreach ($listing as $child) {
			if (count($nodesById) >= $maxNodes) {
				break;
			}
			$name = $child->getName();
			if (!$showHidden && str_starts_with($name, '.')) {
				continue;
			}
			if (($child->getPermissions() & Constants::PERMISSION_READ) === 0) {
				continue;
			}
			$id = $child->getId();
			if ($id > 0) {
				$nodesById[$id] = $child;
			}
			if ($child instanceof Folder && $depth < $maxDepth) {
				$subfolders[] = $child;
			}
		}

		foreach ($subfolders as $subfolder) {
			if (count($nodesById) >= $maxNodes) {
				break;
			}
			$this->collectFolderTreeNodes($subfolder, $nodesById, $showHidden, $depth + 1, $maxDepth, $maxNodes);
		}
	}

	private function shouldIncludeNode(Node $node, Folder $userFolder, bool $showHidden): bool {
		if (($node->getPermissions() & Constants::PERMISSION_READ) === 0) {
			return false;
		}
		if ($showHidden) {
			return true;
		}
		$rel = $userFolder->getRelativePath($node->getPath());
		if ($rel === null) {
			return false;
		}
		foreach (explode('/', trim($rel, '/')) as $segment) {
			if ($segment !== '' && str_starts_with($segment, '.')) {
				return false;
			}
		}
		return true;
	}

	/**
	 * @param array<int, bool> $favoriteIds
	 * @param array<string, string> $ownerNameCache
	 * @return array<string, mixed>|null
	 */
	private function formatWorkspaceNode(
		Node $node,
		Folder $userFolder,
		string $userId,
		array $favoriteIds,
		array &$ownerNameCache,
	): ?array {
		$relPath = $userFolder->getRelativePath($node->getPath());
		if ($relPath === null || $relPath === '/' || $relPath === '') {
			return null;
		}

		$isFolder = $node instanceof Folder;
		if (!$isFolder && !($node instanceof File)) {
			return null;
		}

		$id = $node->getId();
		$name = $node->getName();
		$mimetype = $isFolder ? 'httpd/unix-directory' : $node->getMimeType();
		$permissions = $node->getPermissions();

		$ownerUser = $node->getOwner();
		$ownerId = $ownerUser ? $ownerUser->getUID() : $userId;
		$isOwnedByMe = ($ownerId === $userId);

		$storage = $node->getStorage();
		$isSharedStorage = $storage->instanceOfStorage(ISharedStorage::class);
		$isSharedWithMe = !$isOwnedByMe || $isSharedStorage;

		if ($isOwnedByMe) {
			$ownerDisplayName = 'me';
		} else {
			if (!isset($ownerNameCache[$ownerId])) {
				$ownerNameCache[$ownerId] = $this->userManager->get($ownerId)?->getDisplayName() ?? $ownerId;
			}
			$ownerDisplayName = $ownerNameCache[$ownerId];
		}

		$parentDir = dirname($relPath);
		if ($parentDir === '.' || $parentDir === '\\') {
			$parentDir = '/';
		}

		if ($parentDir === '/') {
			$locationLabel = $isSharedWithMe ? 'Shared with me' : 'My Files';
			$suggestedSubtitle = $isSharedWithMe ? 'in Shared with me' : 'in My Files';
		} else {
			$parentBase = basename($parentDir);
			$locationLabel = $parentBase;
			$suggestedSubtitle = 'in ' . $parentBase;
		}

		$openUrl = $isFolder
			? $this->urlGenerator->linkToRoute('files.view.indexViewFileid', [
				'view' => 'files',
				'fileid' => (string)$id,
			]) . '?dir=' . rawurlencode($relPath)
			: $this->urlGenerator->linkToRoute('files.view.indexViewFileid', [
				'view' => 'files',
				'fileid' => (string)$id,
			]) . '?dir=' . rawurlencode($parentDir) . '&openfile=true';

		$folderUrl = $this->urlGenerator->linkToRoute('files.view.indexViewFileid', [
			'view' => 'files',
			'fileid' => (string)$id,
		]) . '?dir=' . rawurlencode($parentDir);

		$shareUrl = $this->urlGenerator->linkToRoute('files.view.indexViewFileid', [
			'view' => 'files',
			'fileid' => (string)$id,
		]) . '?dir=' . rawurlencode($parentDir) . '&opendetails=true';

		$encodedSegments = array_map('rawurlencode', array_filter(explode('/', trim($relPath, '/')), static fn (string $s) => $s !== ''));
		$davUrl = $this->urlGenerator->linkTo('', 'remote.php/dav/files/' . rawurlencode($userId) . '/' . implode('/', $encodedSegments));

		return [
			'id' => $id,
			'name' => $name,
			'type' => $isFolder ? 'folder' : 'file',
			'mimetype' => $mimetype,
			'iconKind' => self::detectIconKind($isFolder, $mimetype, $name),
			'appFilter' => $isFolder ? null : self::detectOfficeStudioApp($mimetype, $name),
			'size' => max(0, (int)$node->getSize()),
			'mtime' => (int)$node->getMTime(),
			'ownerId' => $ownerId,
			'ownerDisplayName' => $ownerDisplayName,
			'isOwnedByMe' => $isOwnedByMe,
			'isSharedWithMe' => $isSharedWithMe,
			'relativePath' => $relPath,
			'parentDir' => $parentDir,
			'locationLabel' => $locationLabel,
			'suggestedSubtitle' => $suggestedSubtitle,
			'favorite' => isset($favoriteIds[$id]),
			'canUpdate' => ($permissions & Constants::PERMISSION_UPDATE) !== 0,
			'canDelete' => ($permissions & Constants::PERMISSION_DELETE) !== 0,
			'canShare' => ($permissions & Constants::PERMISSION_SHARE) !== 0,
			'openUrl' => $openUrl,
			'folderUrl' => $folderUrl,
			'shareUrl' => $shareUrl,
			'davUrl' => $davUrl,
		];
	}

	/**
	 * Toggle favorite flag for a readable file/folder node owned by or shared with $userId.
	 */
	public function setFavorite(string $userId, int $fileId, bool $favorite): bool {
		if ($fileId <= 0) {
			return false;
		}
		$userFolder = $this->rootFolder->getUserFolder($userId);
		$nodes = $userFolder->getById($fileId);
		$readableNode = null;
		foreach ($nodes as $candidate) {
			if (($candidate->getPermissions() & Constants::PERMISSION_READ) !== 0) {
				$readableNode = $candidate;
				break;
			}
		}
		if ($readableNode === null) {
			return false;
		}

		$tags = $this->tagManager->load('files', [], false, $userId);
		if ($tags === null) {
			return false;
		}
		return $favorite ? $tags->addToFavorites($fileId) : $tags->removeFromFavorites($fileId);
	}

	/**
	 * @return array<int, bool>
	 */
	private function getFavoriteFileIds(string $userId): array {
		try {
			$tags = $this->tagManager->load('files', [], false, $userId);
			$objectIds = $tags?->getFavorites();
			if (!is_array($objectIds)) {
				return [];
			}
			$map = [];
			foreach ($objectIds as $objId) {
				$map[(int)$objId] = true;
			}
			return $map;
		} catch (Throwable) {
			return [];
		}
	}
}
