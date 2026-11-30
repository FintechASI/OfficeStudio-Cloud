<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 OfficeStudio Cloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Dashboard\Controller;

use OCA\Dashboard\Service\WorkspaceOverviewService;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\FrontpageRoute;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\OpenAPI;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;
use OCP\IUserSession;

#[OpenAPI(scope: OpenAPI::SCOPE_IGNORE)]
class WorkspaceController extends Controller {
	public function __construct(
		string $appName,
		IRequest $request,
		private IUserSession $userSession,
		private WorkspaceOverviewService $overviewService,
	) {
		parent::__construct($appName, $request);
	}

	/**
	 * Return actual storage overview, mutually exclusive category breakdown,
	 * suggested folders, and recent items for the authenticated user.
	 */
	#[NoAdminRequired]
	#[FrontpageRoute(verb: 'GET', url: '/api/v1/workspace-overview')]
	public function overview(): JSONResponse {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return new JSONResponse(['message' => 'Unauthorized'], Http::STATUS_UNAUTHORIZED);
		}

		return new JSONResponse($this->overviewService->getOverview($user->getUID()));
	}

	/**
	 * Toggle favorite state for a file or folder accessible to the authenticated user.
	 */
	#[NoAdminRequired]
	#[FrontpageRoute(verb: 'POST', url: '/api/v1/favorite')]
	public function setFavorite(int $fileId = 0, bool $favorite = true): JSONResponse {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return new JSONResponse(['message' => 'Unauthorized'], Http::STATUS_UNAUTHORIZED);
		}

		if ($fileId <= 0) {
			return new JSONResponse(['message' => 'Invalid file id'], Http::STATUS_BAD_REQUEST);
		}

		$updated = $this->overviewService->setFavorite($user->getUID(), $fileId, $favorite);
		if (!$updated) {
			return new JSONResponse(['message' => 'Item not found or access denied'], Http::STATUS_FORBIDDEN);
		}

		return new JSONResponse(['favorite' => $favorite, 'fileId' => $fileId]);
	}
}
