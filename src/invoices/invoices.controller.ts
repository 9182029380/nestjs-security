import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { InvoicesService } from './invoices.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/enums';
import { User } from '../users/user.entity';
import {
  CreateInvoiceDto,
  AcknowledgeInvoiceDto,
  ApproveInvoiceDto,
  RejectInvoiceDto,
  RevisionRequiredDto,
  ProcessPaymentDto,
  InvoiceFilterDto,
} from './dto/invoice.dto';

@ApiTags('Invoices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  // ─── Dashboard Stats ──────────────────────────────────────────────────────
  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard statistics (role-filtered)' })
  getDashboard(@CurrentUser() user: User) {
    return this.invoicesService.getDashboardStats(user);
  }

  // ─── List Invoices ────────────────────────────────────────────────────────
  @Get()
  @ApiOperation({ summary: 'List invoices (filtered by role)' })
  getInvoices(@CurrentUser() user: User, @Query() filters: InvoiceFilterDto) {
    return this.invoicesService.getInvoices(user, filters);
  }

  // ─── Get Single Invoice ───────────────────────────────────────────────────
  @Get(':id')
  @ApiOperation({ summary: 'Get invoice by ID' })
  getInvoice(@Param('id') id: string, @CurrentUser() user: User) {
    return this.invoicesService.getInvoiceById(id, user);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TRAINER ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────

  @Post()
  @Roles(Role.TRAINER)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '[TRAINER] Create Invoice (Draft)',
    description: 'Creates invoice as DRAFT. Taxes auto-calculated per Indian tax rules.',
  })
  createInvoice(@CurrentUser() user: User, @Body() dto: CreateInvoiceDto) {
    return this.invoicesService.createInvoice(user, dto);
  }

  @Patch(':id/submit')
  @Roles(Role.TRAINER)
  @ApiOperation({
    summary: '[TRAINER] Submit Invoice',
    description: 'Submit draft/revision-required invoice to accountant',
  })
  submitInvoice(@Param('id') id: string, @CurrentUser() user: User) {
    return this.invoicesService.submitInvoice(id, user.id);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ACCOUNTANT ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────

  @Patch(':id/acknowledge')
  @Roles(Role.ACCOUNTANT)
  @ApiOperation({
    summary: '[ACCOUNTANT] Acknowledge Invoice',
    description: 'Accountant acknowledges receipt of submitted invoice',
  })
  acknowledgeInvoice(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: AcknowledgeInvoiceDto,
  ) {
    return this.invoicesService.acknowledgeInvoice(id, user, dto);
  }

  @Patch(':id/request-revision')
  @Roles(Role.ACCOUNTANT)
  @ApiOperation({
    summary: '[ACCOUNTANT] Request Revision',
    description: 'Request trainer to revise invoice with missing/incorrect details',
  })
  requestRevision(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: RevisionRequiredDto,
  ) {
    return this.invoicesService.requestRevision(id, user, dto);
  }

  @Post(':id/missing-details')
  @Roles(Role.ACCOUNTANT)
  @ApiOperation({
    summary: '[ACCOUNTANT] Send Missing Details Note',
    description: 'Send a note to trainer about missing information (without changing invoice status)',
  })
  sendMissingDetailsNote(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body('notes') notes: string,
  ) {
    return this.invoicesService.sendMissingDetailsNote(id, user, notes);
  }

  @Patch(':id/process-payment')
  @Roles(Role.ACCOUNTANT)
  @ApiOperation({
    summary: '[ACCOUNTANT] Process Payment',
    description: 'Mark payment as processed with UTR reference number',
  })
  processPayment(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: ProcessPaymentDto,
  ) {
    return this.invoicesService.processPayment(id, user, dto);
  }

  @Patch(':id/reject')
  @Roles(Role.ACCOUNTANT, Role.MANAGER)
  @ApiOperation({
    summary: '[ACCOUNTANT/MANAGER] Reject Invoice',
    description: 'Reject an invoice with reason',
  })
  rejectInvoice(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: RejectInvoiceDto,
  ) {
    return this.invoicesService.rejectInvoice(id, user, dto);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MANAGER ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────

  @Patch(':id/approve')
  @Roles(Role.MANAGER)
  @ApiOperation({
    summary: '[MANAGER] Approve Invoice',
    description: 'Manager approves acknowledged invoice for payment',
  })
  approveInvoice(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: ApproveInvoiceDto,
  ) {
    return this.invoicesService.approveInvoice(id, user, dto);
  }
}
