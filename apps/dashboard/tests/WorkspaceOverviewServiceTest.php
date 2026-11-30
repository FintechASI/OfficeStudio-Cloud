<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 OfficeStudio Cloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Dashboard\Tests;

use OCA\Dashboard\Service\WorkspaceOverviewService;
use OCP\Constants;
use OCP\DB\IResult;
use OCP\DB\QueryBuilder\IExpressionBuilder;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\Files\IRootFolder;
use OCP\Files\IUserFolder;
use OCP\Files\Node;
use OCP\IConfig;
use OCP\IDBConnection;
use OCP\ITagManager;
use OCP\ITags;
use OCP\IURLGenerator;
use OCP\IUserManager;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

class WorkspaceOverviewServiceTest extends TestCase {
	public static function categoryProvider(): array {
		return [
			'plain text welcome' => ['text/plain', 'welcome.txt', WorkspaceOverviewService::CATEGORY_FILES],
			'markdown note' => ['text/markdown', 'Roadmap.md', WorkspaceOverviewService::CATEGORY_FILES],
			'csv data' => ['text/csv', 'export.csv', WorkspaceOverviewService::CATEGORY_FILES],
			'mp4 video' => ['video/mp4', 'demo.mp4', WorkspaceOverviewService::CATEGORY_FILES],
			'zip archive' => ['application/zip', 'bundle.zip', WorkspaceOverviewService::CATEGORY_FILES],
			'jpeg photo' => ['image/jpeg', 'vacation.jpg', WorkspaceOverviewService::CATEGORY_PHOTOS],
			'png screenshot' => ['image/png', 'screen.png', WorkspaceOverviewService::CATEGORY_PHOTOS],
			'heic photo with generic mime' => ['application/octet-stream', 'IMG_2026.HEIC', WorkspaceOverviewService::CATEGORY_PHOTOS],
			'docx document' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Q1 Plan.docx', WorkspaceOverviewService::CATEGORY_OFFICESTUDIO],
			'xlsx spreadsheet' => ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Sales.xlsx', WorkspaceOverviewService::CATEGORY_OFFICESTUDIO],
			'pptx presentation' => ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'Pitch.pptx', WorkspaceOverviewService::CATEGORY_OFFICESTUDIO],
			'native design file' => ['application/octet-stream', 'Brand Assets.design', WorkspaceOverviewService::CATEGORY_OFFICESTUDIO],
			'svg vector design' => ['image/svg+xml', 'logo.svg', WorkspaceOverviewService::CATEGORY_OFFICESTUDIO],
			'pdf contract' => ['application/pdf', 'Contract.pdf', WorkspaceOverviewService::CATEGORY_OFFICESTUDIO],
			'pkcs7 signature' => ['application/pkcs7-signature', 'Contract.pdf.p7s', WorkspaceOverviewService::CATEGORY_OFFICESTUDIO],
			'iso disk image' => ['application/x-iso9660-image', 'ubuntu.iso', WorkspaceOverviewService::CATEGORY_OTHER],
			'unknown binary' => ['application/octet-stream', 'firmware.bin', WorkspaceOverviewService::CATEGORY_OTHER],
		];
	}

	#[DataProvider('categoryProvider')]
	public function testClassifyFileCategoryIsMutuallyExclusive(string $mime, string $filename, string $expected): void {
		$actual = WorkspaceOverviewService::classifyFileCategory($mime, $filename);
		$this->assertSame($expected, $actual);
	}

	public function testComputeStorageCategoriesSumsDisjointLeafFilesAndReconcilesOverhead(): void {
		$db = $this->createMock(IDBConnection::class);
		$rootFolder = $this->createMock(IRootFolder::class);
		$userManager = $this->createMock(IUserManager::class);
		$urlGenerator = $this->createMock(IURLGenerator::class);
		$config = $this->createMock(IConfig::class);
		$tagManager = $this->createMock(ITagManager::class);
		$logger = $this->createMock(LoggerInterface::class);

		$expr = $this->createMock(IExpressionBuilder::class);

		$storageQb = $this->createMock(IQueryBuilder::class);
		$storageQb->method('expr')->willReturn($expr);
		$storageQb->method('select')->willReturnSelf();
		$storageQb->method('from')->willReturnSelf();
		$storageQb->method('where')->willReturnSelf();
		$storageResult = $this->createMock(IResult::class);
		$storageResult->method('fetchAssociative')->willReturn(['numeric_id' => 2]);
		$storageQb->method('executeQuery')->willReturn($storageResult);

		$filesQb = $this->createMock(IQueryBuilder::class);
		$filesQb->method('expr')->willReturn($expr);
		$filesQb->method('select')->willReturnSelf();
		$filesQb->method('from')->willReturnSelf();
		$filesQb->method('leftJoin')->willReturnSelf();
		$filesQb->method('where')->willReturnSelf();
		$filesQb->method('andWhere')->willReturnSelf();

		$filesResult = $this->createMock(IResult::class);
		$filesResult->method('fetchAssociative')->willReturnOnConsecutiveCalls(
			['name' => 'welcome.txt', 'size' => 200, 'mimetype' => 'text/plain'],
			['name' => 'photo.jpg', 'size' => 1000, 'mimetype' => 'image/jpeg'],
			['name' => 'logo.svg', 'size' => 300, 'mimetype' => 'image/svg+xml'],
			['name' => 'Report.docx', 'size' => 500, 'mimetype' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
			['name' => 'raw.bin', 'size' => 100, 'mimetype' => 'application/octet-stream'],
			false,
		);
		$filesQb->method('executeQuery')->willReturn($filesResult);

		$db->expects($this->exactly(2))
			->method('getQueryBuilder')
			->willReturnOnConsecutiveCalls($storageQb, $filesQb);

		$service = new WorkspaceOverviewService(
			$db,
			$rootFolder,
			$userManager,
			$urlGenerator,
			$config,
			$tagManager,
			$logger,
		);

		// Reported used includes 50 bytes of non-files/ overhead (e.g. versions), total = 2150
		$categories = $service->computeStorageCategoriesFromCache('admin', 2150);

		$this->assertSame([
			'files' => 200,
			'photos' => 1000,
			'officestudio' => 800,
			'other' => 150,
		], $categories);
		$this->assertSame(2150, array_sum($categories));
	}

	public function testSetFavoriteEnforcesReadPermissionBeforeMutatingTag(): void {
		$db = $this->createMock(IDBConnection::class);
		$rootFolder = $this->createMock(IRootFolder::class);
		$userManager = $this->createMock(IUserManager::class);
		$urlGenerator = $this->createMock(IURLGenerator::class);
		$config = $this->createMock(IConfig::class);
		$tagManager = $this->createMock(ITagManager::class);
		$logger = $this->createMock(LoggerInterface::class);

		$unreadableNode = $this->createMock(Node::class);
		$unreadableNode->method('getPermissions')->willReturn(0);

		$readableNode = $this->createMock(Node::class);
		$readableNode->method('getPermissions')->willReturn(Constants::PERMISSION_READ);

		$userFolder = $this->createMock(IUserFolder::class);
		$userFolder->method('getById')->willReturnMap([
			[10, [$unreadableNode]],
			[20, [$readableNode]],
		]);
		$rootFolder->method('getUserFolder')->with('alice')->willReturn($userFolder);

		$tags = $this->createMock(ITags::class);
		$tags->expects($this->once())->method('addToFavorites')->with(20)->willReturn(true);
		$tagManager->method('load')->with('files', [], false, 'alice')->willReturn($tags);

		$service = new WorkspaceOverviewService(
			$db,
			$rootFolder,
			$userManager,
			$urlGenerator,
			$config,
			$tagManager,
			$logger,
		);

		$this->assertFalse($service->setFavorite('alice', 10, true));
		$this->assertTrue($service->setFavorite('alice', 20, true));
	}

	public function testDetectIconKindDistinguishesFoldersCodePhotosAndOfficeFormats(): void {
		$this->assertSame('folder', WorkspaceOverviewService::detectIconKind(true, 'httpd/unix-directory', 'Projects'));
		$this->assertSame('code', WorkspaceOverviewService::detectIconKind(false, 'application/json', 'applet_access_history.json'));
		$this->assertSame('photo', WorkspaceOverviewService::detectIconKind(false, 'image/png', 'logo.png'));
		$this->assertSame('spreadsheet', WorkspaceOverviewService::detectIconKind(false, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'budget.xlsx'));
		$this->assertSame('pdf', WorkspaceOverviewService::detectIconKind(false, 'application/pdf', 'plan.pdf'));
	}
}
