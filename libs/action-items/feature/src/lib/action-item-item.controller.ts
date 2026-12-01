import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  assertTenantScope,
  CurrentUser,
  JwtAuthGuard,
  Permission,
  PermissionsGuard,
  RequestUser,
  RequirePermissions,
} from '@africahr/platform-auth';
import { ActionItemService } from './action-item.service';
import { UpdateActionItemDto } from './dto/update-action-item.dto';
import { ActionItemResponseDto } from './dto/action-item-response.dto';

/**
 * Item-level actions on an existing action item - no organizationId in
 * the URL (unlike ActionItemController's collection routes), since the
 * item already has one. ActionItemService.requireItem loads the item
 * first and checks assertOrganizationScope against ITS organizationId,
 * so an ORG_ADMIN can never reach another company's item here even
 * though this controller itself doesn't know which company a given id
 * belongs to ahead of time.
 */
@ApiTags('action-items')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(Permission.ACTION_ITEM_MANAGE)
@Controller('tenants/:tenantId/action-items')
export class ActionItemItemController {
  constructor(private readonly actionItems: ActionItemService) {}

  @Get(':id')
  @ApiOkResponse({ type: ActionItemResponseDto })
  findById(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.actionItems.findById(tenantId, id, actor);
  }

  @Patch(':id')
  @ApiOkResponse({ type: ActionItemResponseDto })
  update(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateActionItemDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.actionItems.update(tenantId, id, dto, actor);
  }

  @Post(':id/complete')
  @ApiOkResponse({ type: ActionItemResponseDto })
  complete(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.actionItems.complete(tenantId, id, actor);
  }

  @Post(':id/cancel')
  @ApiOkResponse({ type: ActionItemResponseDto })
  cancel(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.actionItems.cancel(tenantId, id, actor);
  }
}
