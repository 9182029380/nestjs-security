import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { UsersService, UpdateProfileDto, CreateStaffDto } from './users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/enums';
import { User } from './user.entity';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ─── Trainer: Update own profile ──────────────────────────────────────────
  @Patch('profile')
  @ApiOperation({ summary: 'Update my profile (bank details, address, GST info)' })
  updateProfile(@CurrentUser() user: User, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.id, dto);
  }

  // ─── All roles: list trainers ─────────────────────────────────────────────
  @Get('trainers')
  @Roles(Role.ADMIN, Role.ACCOUNTANT, Role.MANAGER)
  @ApiOperation({ summary: '[ADMIN/ACCOUNTANT/MANAGER] List all trainers' })
  getTrainers() {
    return this.usersService.getTrainersList();
  }

  // ─── Admin: List all users ────────────────────────────────────────────────
  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '[ADMIN] List all users' })
  getUsers(@Query('role') role?: Role, @Query('page') page = 1, @Query('limit') limit = 20) {
    return this.usersService.findAll(role, +page, +limit);
  }

  // ─── Admin: Get user by ID ────────────────────────────────────────────────
  @Get(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '[ADMIN] Get user by ID' })
  getUser(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  // ─── Admin: Toggle user active status ────────────────────────────────────
  @Patch(':id/toggle-status')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '[ADMIN] Activate / Deactivate user' })
  toggleStatus(@Param('id') id: string, @CurrentUser() user: User) {
    return this.usersService.toggleUserStatus(id, user.id);
  }

  // ─── Admin: Create Manager ────────────────────────────────────────────────
  @Post('create-manager')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '[ADMIN] Create a Manager account' })
  createManager(@Body() dto: CreateStaffDto) {
    return this.usersService.createManager(dto);
  }
}
