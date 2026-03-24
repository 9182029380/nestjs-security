import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice } from './invoice.entity';
import { User } from '../users/user.entity';
import { InvoiceStatus, Role, TaxType } from '../common/enums';
import { NotificationsService } from '../notifications/notifications.service';
import { MailService } from '../notifications/mail.service';
import { NotificationType } from '../notifications/notification.entity';
import {
  CreateInvoiceDto,
  AcknowledgeInvoiceDto,
  ApproveInvoiceDto,
  RejectInvoiceDto,
  RevisionRequiredDto,
  ProcessPaymentDto,
  InvoiceFilterDto,
} from './dto/invoice.dto';

@Injectable()
export class InvoicesService {
  private readonly logger = new Logger(InvoicesService.name);

  constructor(
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private notificationsService: NotificationsService,
    private mailService: MailService,
  ) {}

  // ─── Generate Invoice Number ──────────────────────────────────────────────
  private async generateInvoiceNumber(): Promise<string> {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    // Financial year: Apr-Mar
    const fyStart = month >= 4 ? year : year - 1;
    const fy = `${fyStart}-${String(fyStart + 1).slice(-2)}`;

    const count = await this.invoiceRepository.count({
      where: { financialYear: fy },
    });

    const seq = String(count + 1).padStart(4, '0');
    return `INV-${fy}-${seq}`;
  }

  // ─── Calculate Tax (Indian system) ───────────────────────────────────────
  private calculateTax(dto: CreateInvoiceDto, baseAmount: number) {
    let cgstRate = 0, sgstRate = 0, igstRate = 0;
    let cgstAmount = 0, sgstAmount = 0, igstAmount = 0;
    let totalGstAmount = 0;
    let tdsRate = 0, tdsAmount = 0;

    if (dto.taxType === TaxType.GST) {
      // GST on training services: 18%
      if (dto.isInterState) {
        igstRate = 18;
        igstAmount = parseFloat(((baseAmount * igstRate) / 100).toFixed(2));
      } else {
        cgstRate = 9;
        sgstRate = 9;
        cgstAmount = parseFloat(((baseAmount * cgstRate) / 100).toFixed(2));
        sgstAmount = parseFloat(((baseAmount * sgstRate) / 100).toFixed(2));
      }
      totalGstAmount = parseFloat((cgstAmount + sgstAmount + igstAmount).toFixed(2));
    }

    const invoiceTotal = parseFloat((baseAmount + totalGstAmount).toFixed(2));

    // TDS u/s 194J: 10% on professional/technical fees if applicable
    if (dto.applyTds !== false) {
      tdsRate = 10;
      tdsAmount = parseFloat(((baseAmount * tdsRate) / 100).toFixed(2));
    }

    const netPayable = parseFloat((invoiceTotal - tdsAmount).toFixed(2));

    return {
      cgstRate, sgstRate, igstRate,
      cgstAmount, sgstAmount, igstAmount,
      totalGstAmount, invoiceTotal,
      tdsRate, tdsAmount,
      netPayable,
    };
  }

  // ─── Get Financial Year ───────────────────────────────────────────────────
  private getFinancialYear(date: Date): string {
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    const fyStart = month >= 4 ? year : year - 1;
    return `${fyStart}-${String(fyStart + 1).slice(-2)}`;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TRAINER: Create Invoice (Draft)
  // ─────────────────────────────────────────────────────────────────────────
  async createInvoice(trainer: User, dto: CreateInvoiceDto) {
    // Validate trainer has bank details
    if (!trainer.bankAccountNumber || !trainer.ifscCode) {
      throw new BadRequestException(
        'Please complete your bank details in your profile before creating an invoice.',
      );
    }
    if (!trainer.panNumber) {
      throw new BadRequestException('PAN number is mandatory. Please update your profile.');
    }

    const totalHours = parseFloat((dto.numberOfSessions * dto.hoursPerSession).toFixed(2));
    const baseAmount = parseFloat((totalHours * dto.ratePerHour).toFixed(2));
    const invoiceDate = new Date(dto.invoiceDate);
    const financialYear = this.getFinancialYear(invoiceDate);
    const invoiceNumber = await this.generateInvoiceNumber();

    const taxCalc = this.calculateTax(dto, baseAmount);

    const invoice = this.invoiceRepository.create({
      invoiceNumber,
      invoiceDate,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      financialYear,
      trainerId: trainer.id,
      trainer,
      clientName: dto.clientName,
      clientGstin: dto.clientGstin,
      clientAddress: dto.clientAddress,
      clientPan: dto.clientPan,
      serviceType: dto.serviceType,
      trainingTopic: dto.trainingTopic,
      serviceDescription: dto.serviceDescription,
      trainingStartDate: new Date(dto.trainingStartDate),
      trainingEndDate: new Date(dto.trainingEndDate),
      numberOfSessions: dto.numberOfSessions,
      hoursPerSession: dto.hoursPerSession,
      totalHours,
      ratePerHour: dto.ratePerHour,
      baseAmount,
      taxType: dto.taxType,
      ...taxCalc,
      tdsSection: '194J',
      // Bank snapshot from trainer profile
      bankAccountNumber: trainer.bankAccountNumber,
      bankName: trainer.bankName,
      ifscCode: trainer.ifscCode,
      accountHolderName: trainer.accountHolderName,
      upiId: trainer.upiId,
      supportingDocuments: dto.supportingDocuments || [],
      status: InvoiceStatus.DRAFT,
    });

    const saved = await this.invoiceRepository.save(invoice);

    return {
      message: 'Invoice created as draft. Submit it when ready.',
      data: saved,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TRAINER: Submit Invoice
  // ─────────────────────────────────────────────────────────────────────────
  async submitInvoice(invoiceId: string, trainerId: string) {
    const invoice = await this.findInvoiceOrThrow(invoiceId);

    if (invoice.trainerId !== trainerId) {
      throw new ForbiddenException('You can only submit your own invoices.');
    }

    const allowedStatuses = [InvoiceStatus.DRAFT, InvoiceStatus.REVISION_REQUIRED];
    if (!allowedStatuses.includes(invoice.status)) {
      throw new BadRequestException(`Invoice cannot be submitted in status: ${invoice.status}`);
    }

    invoice.status = InvoiceStatus.SUBMITTED;
    invoice.submittedAt = new Date();
    await this.invoiceRepository.save(invoice);

    // Notify all accountants
    const accountants = await this.userRepository.find({
      where: { role: Role.ACCOUNTANT, isActive: true },
    });

    for (const accountant of accountants) {
      await this.notificationsService.create({
        recipientId: accountant.id,
        senderId: trainerId,
        type: NotificationType.INVOICE_SUBMITTED,
        title: `New Invoice: ${invoice.invoiceNumber}`,
        message: `Trainer ${invoice.trainer.fullName} submitted invoice ${invoice.invoiceNumber} for ₹${invoice.netPayable}`,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
      });

      try {
        await this.mailService.sendInvoiceSubmittedEmail(accountant, invoice.trainer, invoice);
      } catch (err) {
        this.logger.warn(`Email failed for accountant ${accountant.email}: ${err.message}`);
      }
    }

    return { message: 'Invoice submitted successfully.', data: invoice };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ACCOUNTANT: Acknowledge Invoice
  // ─────────────────────────────────────────────────────────────────────────
  async acknowledgeInvoice(invoiceId: string, accountant: User, dto: AcknowledgeInvoiceDto) {
    const invoice = await this.findInvoiceOrThrow(invoiceId);

    if (invoice.status !== InvoiceStatus.SUBMITTED) {
      throw new BadRequestException(`Invoice must be in SUBMITTED status. Current: ${invoice.status}`);
    }

    invoice.status = InvoiceStatus.ACKNOWLEDGED;
    invoice.acknowledgedById = accountant.id;
    invoice.acknowledgedAt = new Date();
    invoice.accountantNotes = dto.accountantNotes;
    await this.invoiceRepository.save(invoice);

    // Notify trainer
    await this.notificationsService.create({
      recipientId: invoice.trainerId,
      senderId: accountant.id,
      type: NotificationType.INVOICE_ACKNOWLEDGED,
      title: `Invoice Acknowledged: ${invoice.invoiceNumber}`,
      message: `Your invoice ${invoice.invoiceNumber} has been acknowledged. Pending manager approval.`,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
    });

    // Notify all managers
    const managers = await this.userRepository.find({
      where: { role: Role.MANAGER, isActive: true },
    });
    for (const manager of managers) {
      await this.notificationsService.create({
        recipientId: manager.id,
        senderId: accountant.id,
        type: NotificationType.INVOICE_ACKNOWLEDGED,
        title: `Invoice Ready for Approval: ${invoice.invoiceNumber}`,
        message: `Invoice ${invoice.invoiceNumber} from ${invoice.trainer.fullName} has been acknowledged and needs your approval.`,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
      });
    }

    try {
      await this.mailService.sendInvoiceAcknowledgedEmail(invoice.trainer, invoice);
    } catch (err) {
      this.logger.warn(`Email failed: ${err.message}`);
    }

    return { message: 'Invoice acknowledged successfully.', data: invoice };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MANAGER: Approve Invoice
  // ─────────────────────────────────────────────────────────────────────────
  async approveInvoice(invoiceId: string, manager: User, dto: ApproveInvoiceDto) {
    const invoice = await this.findInvoiceOrThrow(invoiceId);

    if (invoice.status !== InvoiceStatus.ACKNOWLEDGED) {
      throw new BadRequestException(`Invoice must be ACKNOWLEDGED before approval. Current: ${invoice.status}`);
    }

    invoice.status = InvoiceStatus.APPROVED;
    invoice.approvedById = manager.id;
    invoice.approvedAt = new Date();
    invoice.managerNotes = dto.managerNotes;
    await this.invoiceRepository.save(invoice);

    // Notify trainer
    await this.notificationsService.create({
      recipientId: invoice.trainerId,
      senderId: manager.id,
      type: NotificationType.INVOICE_APPROVED,
      title: `Invoice Approved: ${invoice.invoiceNumber}`,
      message: `Your invoice ${invoice.invoiceNumber} has been approved. Payment will be processed shortly.`,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
    });

    // Notify accountants to process payment
    const accountants = await this.userRepository.find({
      where: { role: Role.ACCOUNTANT, isActive: true },
    });
    for (const accountant of accountants) {
      await this.notificationsService.create({
        recipientId: accountant.id,
        senderId: manager.id,
        type: NotificationType.INVOICE_APPROVED,
        title: `Process Payment: ${invoice.invoiceNumber}`,
        message: `Invoice ${invoice.invoiceNumber} approved by manager. Please process payment of ₹${invoice.netPayable}.`,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
      });

      try {
        await this.mailService.sendInvoiceApprovedEmail(accountant, invoice, false);
      } catch (err) {
        this.logger.warn(`Email failed: ${err.message}`);
      }
    }

    try {
      await this.mailService.sendInvoiceApprovedEmail(invoice.trainer, invoice, true);
    } catch (err) {
      this.logger.warn(`Email failed: ${err.message}`);
    }

    return { message: 'Invoice approved successfully.', data: invoice };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MANAGER / ACCOUNTANT: Reject Invoice
  // ─────────────────────────────────────────────────────────────────────────
  async rejectInvoice(invoiceId: string, actor: User, dto: RejectInvoiceDto) {
    const invoice = await this.findInvoiceOrThrow(invoiceId);

    const rejectableStatuses = [
      InvoiceStatus.SUBMITTED,
      InvoiceStatus.ACKNOWLEDGED,
      InvoiceStatus.APPROVED,
    ];
    if (!rejectableStatuses.includes(invoice.status)) {
      throw new BadRequestException(`Invoice cannot be rejected in status: ${invoice.status}`);
    }

    invoice.status = InvoiceStatus.REJECTED;
    invoice.rejectionReason = dto.reason;
    await this.invoiceRepository.save(invoice);

    await this.notificationsService.create({
      recipientId: invoice.trainerId,
      senderId: actor.id,
      type: NotificationType.INVOICE_REJECTED,
      title: `Invoice Rejected: ${invoice.invoiceNumber}`,
      message: `Your invoice ${invoice.invoiceNumber} has been rejected. Reason: ${dto.reason}`,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
    });

    try {
      await this.mailService.sendInvoiceRejectedEmail(invoice.trainer, invoice, dto.reason, false);
    } catch (err) {
      this.logger.warn(`Email failed: ${err.message}`);
    }

    return { message: 'Invoice rejected.', data: invoice };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ACCOUNTANT: Request Revision (missing details)
  // ─────────────────────────────────────────────────────────────────────────
  async requestRevision(invoiceId: string, accountant: User, dto: RevisionRequiredDto) {
    const invoice = await this.findInvoiceOrThrow(invoiceId);

    if (invoice.status !== InvoiceStatus.SUBMITTED) {
      throw new BadRequestException('Can only request revision on SUBMITTED invoices.');
    }

    invoice.status = InvoiceStatus.REVISION_REQUIRED;
    invoice.revisionNotes = dto.revisionNotes;
    await this.invoiceRepository.save(invoice);

    await this.notificationsService.create({
      recipientId: invoice.trainerId,
      senderId: accountant.id,
      type: NotificationType.REVISION_REQUIRED,
      title: `Revision Required: ${invoice.invoiceNumber}`,
      message: `Please revise your invoice ${invoice.invoiceNumber}. Notes: ${dto.revisionNotes}`,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
    });

    try {
      await this.mailService.sendInvoiceRejectedEmail(invoice.trainer, invoice, dto.revisionNotes, true);
    } catch (err) {
      this.logger.warn(`Email failed: ${err.message}`);
    }

    return { message: 'Revision requested. Trainer has been notified.', data: invoice };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ACCOUNTANT: Process Payment
  // ─────────────────────────────────────────────────────────────────────────
  async processPayment(invoiceId: string, accountant: User, dto: ProcessPaymentDto) {
    const invoice = await this.findInvoiceOrThrow(invoiceId);

    if (invoice.status !== InvoiceStatus.APPROVED) {
      throw new BadRequestException('Only APPROVED invoices can have payment processed.');
    }

    invoice.status = InvoiceStatus.PAYMENT_INITIATED;
    invoice.paymentProcessedById = accountant.id;
    invoice.paymentProcessedAt = new Date();
    invoice.paymentReference = dto.paymentReference;
    invoice.paymentDate = new Date(dto.paymentDate);
    if (dto.accountantNotes) invoice.accountantNotes = dto.accountantNotes;
    await this.invoiceRepository.save(invoice);

    // Mark as PAID immediately after payment initiation
    invoice.status = InvoiceStatus.PAID;
    await this.invoiceRepository.save(invoice);

    await this.notificationsService.create({
      recipientId: invoice.trainerId,
      senderId: accountant.id,
      type: NotificationType.INVOICE_PAID,
      title: `Payment Processed: ${invoice.invoiceNumber}`,
      message: `Payment of ₹${invoice.netPayable} for invoice ${invoice.invoiceNumber} has been processed. UTR: ${dto.paymentReference}`,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
    });

    try {
      await this.mailService.sendPaymentProcessedEmail(invoice.trainer, invoice);
    } catch (err) {
      this.logger.warn(`Email failed: ${err.message}`);
    }

    return { message: 'Payment processed and invoice marked as PAID.', data: invoice };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ACCOUNTANT: Send Missing Details Note
  // ─────────────────────────────────────────────────────────────────────────
  async sendMissingDetailsNote(invoiceId: string, accountant: User, notes: string) {
    const invoice = await this.findInvoiceOrThrow(invoiceId);

    await this.notificationsService.create({
      recipientId: invoice.trainerId,
      senderId: accountant.id,
      type: NotificationType.MISSING_DETAILS,
      title: `Missing Details: ${invoice.invoiceNumber}`,
      message: notes,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
    });

    try {
      await this.mailService.sendMissingDetailsEmail(invoice.trainer, invoice, notes);
    } catch (err) {
      this.logger.warn(`Email failed: ${err.message}`);
    }

    return { message: 'Missing details note sent to trainer.' };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LIST & GET
  // ─────────────────────────────────────────────────────────────────────────
  async getInvoices(user: User, filters: InvoiceFilterDto) {
    const { status, trainerId, financialYear, fromDate, toDate, page = 1, limit = 20 } = filters;

    const qb = this.invoiceRepository
      .createQueryBuilder('invoice')
      .leftJoinAndSelect('invoice.trainer', 'trainer')
      .orderBy('invoice.createdAt', 'DESC');

    // Trainers can only see their own
    if (user.role === Role.TRAINER) {
      qb.where('invoice.trainer_id = :trainerId', { trainerId: user.id });
    } else {
      if (trainerId) qb.andWhere('invoice.trainer_id = :trainerId', { trainerId });
    }

    if (status) qb.andWhere('invoice.status = :status', { status });
    if (financialYear) qb.andWhere('invoice.financial_year = :financialYear', { financialYear });
    if (fromDate) qb.andWhere('invoice.invoice_date >= :fromDate', { fromDate });
    if (toDate) qb.andWhere('invoice.invoice_date <= :toDate', { toDate });

    const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      message: 'Invoices fetched',
      data: {
        items,
        total,
        page: +page,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getInvoiceById(invoiceId: string, user: User) {
    const invoice = await this.invoiceRepository.findOne({
      where: { id: invoiceId },
      relations: ['trainer', 'acknowledgedBy', 'approvedBy', 'paymentProcessedBy'],
    });

    if (!invoice) throw new NotFoundException('Invoice not found.');

    if (user.role === Role.TRAINER && invoice.trainerId !== user.id) {
      throw new ForbiddenException('You can only view your own invoices.');
    }

    return { message: 'Invoice fetched', data: invoice };
  }

  async getDashboardStats(user: User) {
    const qb = this.invoiceRepository.createQueryBuilder('invoice');

    if (user.role === Role.TRAINER) {
      qb.where('invoice.trainer_id = :id', { id: user.id });
    }

    const statuses = Object.values(InvoiceStatus);
    const stats: Record<string, number> = {};

    for (const status of statuses) {
      const cloned = qb.clone().andWhere('invoice.status = :status', { status });
      stats[status] = await cloned.getCount();
    }

    const totalAmount = await this.invoiceRepository
      .createQueryBuilder('invoice')
      .select('SUM(invoice.net_payable)', 'total')
      .where(user.role === Role.TRAINER ? 'invoice.trainer_id = :id' : '1=1', { id: user.id })
      .andWhere('invoice.status = :status', { status: InvoiceStatus.PAID })
      .getRawOne();

    return {
      message: 'Dashboard stats',
      data: {
        invoicesByStatus: stats,
        totalPaidAmount: parseFloat(totalAmount?.total || '0'),
        role: user.role,
      },
    };
  }

  private async findInvoiceOrThrow(invoiceId: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id: invoiceId },
      relations: ['trainer'],
    });
    if (!invoice) throw new NotFoundException(`Invoice ${invoiceId} not found.`);
    return invoice;
  }
}
