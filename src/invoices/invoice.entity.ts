import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { InvoiceStatus, ServiceType, TaxType } from '../common/enums';

@Entity('invoices')
export class Invoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // ─── Invoice Identity ─────────────────────────────────────────────────────
  @Column({ name: 'invoice_number', length: 30, unique: true })
  invoiceNumber: string; // e.g., INV-2024-0001

  @Column({ name: 'invoice_date', type: 'date' })
  invoiceDate: Date;

  @Column({ name: 'due_date', type: 'date', nullable: true })
  dueDate: Date;

  @Column({
    name: 'financial_year',
    length: 10,
  })
  financialYear: string; // e.g., 2024-25

  // ─── Parties ──────────────────────────────────────────────────────────────
  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'trainer_id' })
  trainer: User;

  @Column({ name: 'trainer_id' })
  trainerId: string;

  // Client/Company receiving training
  @Column({ name: 'client_name', length: 200 })
  clientName: string;

  @Column({ name: 'client_gstin', length: 15, nullable: true })
  clientGstin: string;

  @Column({ name: 'client_address', type: 'text', nullable: true })
  clientAddress: string;

  @Column({ name: 'client_pan', length: 10, nullable: true })
  clientPan: string;

  // ─── Service Details ──────────────────────────────────────────────────────
  @Column({
    name: 'service_type',
    type: 'enum',
    enum: ServiceType,
  })
  serviceType: ServiceType;

  @Column({ name: 'service_description', type: 'text' })
  serviceDescription: string;

  @Column({ name: 'training_topic', length: 200 })
  trainingTopic: string;

  @Column({ name: 'training_start_date', type: 'date' })
  trainingStartDate: Date;

  @Column({ name: 'training_end_date', type: 'date' })
  trainingEndDate: Date;

  @Column({ name: 'number_of_sessions', type: 'int', default: 1 })
  numberOfSessions: number;

  @Column({ name: 'hours_per_session', type: 'decimal', precision: 5, scale: 2 })
  hoursPerSession: number;

  @Column({ name: 'total_hours', type: 'decimal', precision: 8, scale: 2 })
  totalHours: number;

  // ─── Pricing ──────────────────────────────────────────────────────────────
  @Column({ name: 'rate_per_hour', type: 'decimal', precision: 10, scale: 2 })
  ratePerHour: number;

  @Column({ name: 'base_amount', type: 'decimal', precision: 12, scale: 2 })
  baseAmount: number; // Total before tax = ratePerHour * totalHours

  // ─── Indian Tax System ────────────────────────────────────────────────────
  @Column({
    name: 'tax_type',
    type: 'enum',
    enum: TaxType,
    default: TaxType.NO_GST,
  })
  taxType: TaxType;

  @Column({ name: 'cgst_rate', type: 'decimal', precision: 5, scale: 2, default: 0 })
  cgstRate: number; // 9% for intra-state

  @Column({ name: 'sgst_rate', type: 'decimal', precision: 5, scale: 2, default: 0 })
  sgstRate: number; // 9% for intra-state

  @Column({ name: 'igst_rate', type: 'decimal', precision: 5, scale: 2, default: 0 })
  igstRate: number; // 18% for inter-state

  @Column({ name: 'cgst_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  cgstAmount: number;

  @Column({ name: 'sgst_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  sgstAmount: number;

  @Column({ name: 'igst_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  igstAmount: number;

  @Column({ name: 'total_gst_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  totalGstAmount: number;

  // TDS - Section 194J (Professional/Technical Services) @ 10%
  @Column({ name: 'tds_rate', type: 'decimal', precision: 5, scale: 2, default: 10 })
  tdsRate: number;

  @Column({ name: 'tds_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  tdsAmount: number;

  @Column({ name: 'tds_section', length: 20, default: '194J' })
  tdsSection: string; // Section 194J for professional fees

  @Column({ name: 'invoice_total', type: 'decimal', precision: 12, scale: 2 })
  invoiceTotal: number; // baseAmount + GST

  @Column({ name: 'net_payable', type: 'decimal', precision: 12, scale: 2 })
  netPayable: number; // invoiceTotal - TDS

  // ─── Bank / Payment Details (snapshot at invoice time) ───────────────────
  @Column({ name: 'bank_account_number', length: 20, nullable: true })
  bankAccountNumber: string;

  @Column({ name: 'bank_name', length: 100, nullable: true })
  bankName: string;

  @Column({ name: 'ifsc_code', length: 11, nullable: true })
  ifscCode: string;

  @Column({ name: 'account_holder_name', length: 100, nullable: true })
  accountHolderName: string;

  @Column({ name: 'upi_id', length: 100, nullable: true })
  upiId: string;

  // ─── Workflow Status ──────────────────────────────────────────────────────
  @Column({
    type: 'enum',
    enum: InvoiceStatus,
    default: InvoiceStatus.DRAFT,
  })
  status: InvoiceStatus;

  // ─── Workflow Actors ──────────────────────────────────────────────────────
  @ManyToOne(() => User, { nullable: true, eager: false })
  @JoinColumn({ name: 'acknowledged_by_id' })
  acknowledgedBy: User;

  @Column({ name: 'acknowledged_by_id', nullable: true })
  acknowledgedById: string;

  @Column({ name: 'acknowledged_at', type: 'timestamp', nullable: true })
  acknowledgedAt: Date;

  @ManyToOne(() => User, { nullable: true, eager: false })
  @JoinColumn({ name: 'approved_by_id' })
  approvedBy: User;

  @Column({ name: 'approved_by_id', nullable: true })
  approvedById: string;

  @Column({ name: 'approved_at', type: 'timestamp', nullable: true })
  approvedAt: Date;

  @ManyToOne(() => User, { nullable: true, eager: false })
  @JoinColumn({ name: 'payment_processed_by_id' })
  paymentProcessedBy: User;

  @Column({ name: 'payment_processed_by_id', nullable: true })
  paymentProcessedById: string;

  @Column({ name: 'payment_processed_at', type: 'timestamp', nullable: true })
  paymentProcessedAt: Date;

  @Column({ name: 'payment_reference', length: 100, nullable: true })
  paymentReference: string; // UTR / Transaction ID

  @Column({ name: 'payment_date', type: 'date', nullable: true })
  paymentDate: Date;

  // ─── Rejection / Notes ────────────────────────────────────────────────────
  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string;

  @Column({ name: 'revision_notes', type: 'text', nullable: true })
  revisionNotes: string;

  @Column({ name: 'accountant_notes', type: 'text', nullable: true })
  accountantNotes: string;

  @Column({ name: 'manager_notes', type: 'text', nullable: true })
  managerNotes: string;

  // ─── Attachments ──────────────────────────────────────────────────────────
  @Column({ name: 'supporting_documents', type: 'json', nullable: true })
  supportingDocuments: string[]; // File paths/URLs

  // ─── Timestamps ───────────────────────────────────────────────────────────
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'submitted_at', type: 'timestamp', nullable: true })
  submittedAt: Date;
}
