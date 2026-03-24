import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsNumberString,
  Length,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMode } from '../../common/enums';

export class RegisterDto {
  // ─── Basic Info ───────────────────────────────────────────────────────────
  @ApiProperty({ example: 'Ramesh Kumar', description: 'Full legal name as per PAN' })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  fullName: string;

  @ApiProperty({ example: 'ramesh@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '9876543210', description: '10-digit mobile number' })
  @IsString()
  @Matches(/^[6-9]\d{9}$/, { message: 'Enter valid 10-digit Indian mobile number' })
  phone: string;

  @ApiProperty({ example: 'Trainer@123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(32)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/, {
    message: 'Password must have uppercase, lowercase, number and special character',
  })
  password: string;

  // ─── Tax / Identity ───────────────────────────────────────────────────────
  @ApiProperty({ example: 'ABCDE1234F', description: 'PAN Number (mandatory for freelancers)' })
  @IsString()
  @Matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, { message: 'Invalid PAN format. e.g. ABCDE1234F' })
  panNumber: string;

  @ApiPropertyOptional({ example: '123456789012' })
  @IsOptional()
  @IsString()
  @Length(12, 12, { message: 'Aadhaar must be 12 digits' })
  @IsNumberString()
  aadhaarNumber?: string;

  @ApiPropertyOptional({ example: '27ABCDE1234F1Z5', description: 'GSTIN if GST registered' })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, {
    message: 'Invalid GSTIN format',
  })
  gstin?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isGstRegistered?: boolean;

  // ─── Address ──────────────────────────────────────────────────────────────
  @ApiProperty({ example: '123, MG Road' })
  @IsString()
  @MaxLength(200)
  addressLine1: string;

  @ApiPropertyOptional({ example: 'Near City Mall' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  addressLine2?: string;

  @ApiProperty({ example: 'Hyderabad' })
  @IsString()
  @MaxLength(100)
  city: string;

  @ApiProperty({ example: 'Telangana' })
  @IsString()
  @MaxLength(100)
  state: string;

  @ApiProperty({ example: '500001' })
  @IsString()
  @Matches(/^[1-9][0-9]{5}$/, { message: 'Invalid Indian PIN code' })
  pincode: string;

  // ─── Bank Details ─────────────────────────────────────────────────────────
  @ApiProperty({ example: '1234567890123456' })
  @IsString()
  @Matches(/^\d{9,18}$/, { message: 'Invalid bank account number' })
  bankAccountNumber: string;

  @ApiProperty({ example: 'State Bank of India' })
  @IsString()
  @MaxLength(100)
  bankName: string;

  @ApiProperty({ example: 'SBIN0001234' })
  @IsString()
  @Matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, { message: 'Invalid IFSC code. e.g. SBIN0001234' })
  ifscCode: string;

  @ApiProperty({ example: 'Ramesh Kumar' })
  @IsString()
  @MaxLength(100)
  accountHolderName: string;

  @ApiProperty({ example: 'SBIN0001234', description: 'Branch name or code' })
  @IsString()
  @MaxLength(100)
  bankBranch: string;

  @ApiPropertyOptional({ enum: PaymentMode, default: PaymentMode.NEFT })
  @IsOptional()
  @IsEnum(PaymentMode)
  preferredPaymentMode?: PaymentMode;

  @ApiPropertyOptional({ example: 'ramesh@upi' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  upiId?: string;

  // ─── Additional Tax Fields ────────────────────────────────────────────────
  @ApiPropertyOptional({ default: true, description: 'TDS applicable @ 10% u/s 194J' })
  @IsOptional()
  @IsBoolean()
  tdsApplicable?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  msmeRegistered?: boolean;

  @ApiPropertyOptional({ example: 'UDYAM-TS-12-0001234' })
  @IsOptional()
  @IsString()
  msmeNumber?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'ramesh@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Trainer@123' })
  @IsString()
  @MinLength(6)
  password: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'ramesh@example.com' })
  @IsEmail()
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ description: 'Reset token from email' })
  @IsString()
  token: string;

  @ApiProperty({ example: 'NewTrainer@456' })
  @IsString()
  @MinLength(8)
  @MaxLength(32)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/, {
    message: 'Password must have uppercase, lowercase, number and special character',
  })
  newPassword: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  currentPassword: string;

  @ApiProperty({ example: 'NewTrainer@456' })
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/, {
    message: 'Password must have uppercase, lowercase, number and special character',
  })
  newPassword: string;
}
