import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { assertTenantScope, CurrentUser, JwtAuthGuard, PermissionsGuard, RequestUser } from '@africahr/platform-auth';
import { ActionItemService } from './action-item.service';
import { ActionItemResponseDto } from './dto/action-item-response.dto';

/**
 * Self-service "my actions" tier - no @RequirePermissions on this
 * controller, any authenticated tenant member with a linked Employee
 * record may see and complete their own items. Must be registered before
 * ActionItemItemController's dynamic ":id" route in the module - same
 * literal-before-dynamic ordering every other self-service controller in
 * this app needs (see MyAnnouncementController).
 */
@ApiTags('action-items')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('tenants/:tenantId/action-items/me')
export class MyActionItemController {
  constructor(private readonly actionItems: ActionItemService) {}

  @Get()
  @ApiOkResponse({ type: ActionItemResponseDto, isArray: true })
  listForSelf(@Param('tenantId') tenantId: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.actionItems.listForSelf(tenantId, actor);
  }

  @Post(':id/complete')
  @ApiOkResponse({ type: ActionItemResponseDto })
  complete(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.actionItems.completeForSelf(tenantId, id, actor);
  }
}
