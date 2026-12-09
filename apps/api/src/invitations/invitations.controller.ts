import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { type JwtPayload } from '../common/interfaces/auth-payload.interface';
import { Role } from '../generated/prisma/enums';
import { InvitationsService } from './invitations.service';
import {
  CreateInvitationDto,
  InvitationCreatedDto,
  InvitationDto,
} from './dto/invitation.dto';

@UseGuards(RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/invitations')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post()
  async create(
    @Body() dto: CreateInvitationDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<InvitationCreatedDto> {
    return this.invitationsService.create(user.userId, dto);
  }

  @Get()
  async findAll(): Promise<InvitationDto[]> {
    return this.invitationsService.findAll();
  }

  @Delete(':id')
  @HttpCode(204)
  async revoke(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.invitationsService.revoke(id);
  }
}
