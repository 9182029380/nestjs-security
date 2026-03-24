import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import * as bcrypt from 'bcryptjs';
import {PaymentMode, Role} from "@/common/enums";


@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // ─── Basic Info ───────────────────────────────────────────────────────────
  @Column({ name: 'full_name', length: 100 })
  fullName: string;

  @Column({ unique: true, length: 150 })
  email: string;

  @Column({ length: 20 })
  phone: string;

  @Exclude()
  @Column()
  password: string;

  @Column({ type: 'enum', enum: Role, default: Role.TRAINER })
  role: Role;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'email_verified', default: false })
  emailVerified: boolean;

  // ─── Trainer-specific: Professional Details ───────────────────────────────
  @Column({ name: 'pan_number', length: 10, nullable: true })
  panNumber: string; // PAN is mandatory for freelancers in India

  @Column({ name: 'aadhaar_number', length: 12, nullable: true })
  aadhaarNumber: string;

  @Column({ name: 'gstin', length: 15, nullable: true })
  gstin: string; // If registered for GST (threshold ₹20L for services)

  @Column({ name: 'is_gst_registered', default: false })
  isGstRegistered: boolean;

  // ─── Trainer-specific: Address ────────────────────────────────────────────
  @Column({ name: 'address_line1', length: 200, nullable: true })
  addressLine1: string;

  @Column({ name: 'address_line2', length: 200, nullable: true })
  addressLine2: string;

  @Column({ name: 'city', length: 100, nullable: true })
  city: string;

  @Column({ name: 'state', length: 100, nullable: true })
  state: string;

  @Column({ name: 'pincode', length: 10, nullable: true })
  pincode: string;

  @Column({ name: 'country', length: 50, default: 'India' })
  country: string;

  // ─── Trainer-specific: Bank Details ──────────────────────────────────────
  @Column({ name: 'bank_account_number', length: 20, nullable: true })
  bankAccountNumber: string;

  @Column({ name: 'bank_name', length: 100, nullable: true })
  bankName: string;

  @Column({ name: 'bank_branch', length: 100, nullable: true })
  bankBranch: string;

  @Column({ name: 'ifsc_code', length: 11, nullable: true })
  ifscCode: string;

  @Column({ name: 'account_holder_name', length: 100, nullable: true })
  accountHolderName: string;

  @Column({
    name: 'preferred_payment_mode',
    type: 'enum',
    enum: PaymentMode,
    nullable: true,
  })
  preferredPaymentMode: PaymentMode;

  @Column({ name: 'upi_id', length: 100, nullable: true })
  upiId: string;

  // ─── Tax Classification ───────────────────────────────────────────────────
  @Column({ name: 'tds_applicable', default: true })
  tdsApplicable: boolean; // TDS @10% on professional fees >₹30,000

  @Column({ name: 'msme_registered', default: false })
  msmeRegistered: boolean;

  @Column({ name: 'msme_number', length: 50, nullable: true })
  msmeNumber: string;

  // ─── Password Reset ───────────────────────────────────────────────────────
  @Exclude()
  @Column({ name: 'reset_token', nullable: true })
  resetToken: string;

  @Exclude()
  @Column({ name: 'reset_token_expiry', type: 'timestamp', nullable: true })
  resetTokenExpiry: Date;

  @Exclude()
  @Column({ name: 'email_verification_token', nullable: true })
  emailVerificationToken: string;

  // ─── Timestamps ───────────────────────────────────────────────────────────
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'last_login', type: 'timestamp', nullable: true })
  lastLogin: Date;

  // ─── Hooks ────────────────────────────────────────────────────────────────
  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    if (this.password && !this.password.startsWith('$2')) {
      this.password = await bcrypt.hash(this.password, 12);
    }
  }

  async validatePassword(plainPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, this.password);
  }
}
