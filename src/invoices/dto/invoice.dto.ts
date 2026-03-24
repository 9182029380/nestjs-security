import {
  IsString,
  IsEnum,
  IsNumber,
  IsDateString,
  IsOptional,
  IsBoolean,
  Min,
  Max,
  MaxLength,
  IsArray,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ServiceType, TaxType } from '../../common/enums';

export class CreateInvoiceDto {
  // ─── Client Details ───────────────────────────────────────────────────────
  @ApiProperty({ example: 'TechCorp India Pvt Ltd' })
  @IsString()
  @MaxLength(200)
  clientName: string;

  @ApiPropertyOptional({ example: '27ABCDE1234F1Z5' })
  @IsOptional()
  @IsString()
  clientGstin?: string;

  @ApiPropertyOptional({ example: '123, Business Park, Mumbai - 400001' })
  @IsOptional()
  @IsString()
  clientAddress?: string;

  @ApiPropertyOptional({ example: 'AAAPL1234C' })
  @IsOptional()
  @IsString()
  clientPan?: string;

  // ─── Service Details ──────────────────────────────────────────────────────
  @ApiProperty({ enum: ServiceType, example: ServiceType.ONLINE_TRAINING })
  @IsEnum(ServiceType)
  serviceType: ServiceType;

  @ApiProperty({ example: 'Advanced Python & Machine Learning Training' })
  @IsString()
  @MaxLength(200)
  trainingTopic: string;

  @ApiProperty({ example: 'Online training on Python programming and ML fundamentals for 15 developers' })
  @IsString()
  serviceDescription: string;

  @ApiProperty({ example: '2024-01-15' })
  @IsDateString()
  trainingStartDate: string;

  @ApiProperty({ example: '2024-01-30' })
  @IsDateString()
  trainingEndDate: string;

  @ApiProperty({ example: 10, description: 'Number of sessions' })
  @IsNumber()
  @Min(1)
  numberOfSessions: number;

  @ApiProperty({ example: 3.0, description: 'Hours per session' })
  @IsNumber()
  @Min(0.5)
  @Max(12)
  hoursPerSession: number;

  // ─── Pricing ──────────────────────────────────────────────────────────────
  @ApiProperty({ example: 5000, description: 'Rate per hour in INR' })
  @IsNumber()
  @Min(1)
  ratePerHour: number;

  @ApiProperty({ example: '2024-01-15', description: 'Invoice date' })
  @IsDateString()
  invoiceDate: string;

  @ApiPropertyOptional({ example: '2024-02-15', description: 'Payment due date' })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  // ─── Tax Configuration ────────────────────────────────────────────────────
  @ApiProperty({ enum: TaxType, example: TaxType.GST })
  @IsEnum(TaxType)
  taxType: TaxType;

  @ApiPropertyOptional({ example: false, description: 'Is inter-state supply? (IGST vs CGST+SGST)' })
  @IsOptional()
  @IsBoolean()
  isInterState?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Apply TDS @ 10% u/s 194J' })
  @IsOptional()
  @IsBoolean()
  applyTds?: boolean;

  // ─── Supporting Documents ─────────────────────────────────────────────────
  @ApiPropertyOptional({ type: [String], description: 'URLs or file paths of supporting documents' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  supportingDocuments?: string[];
}

export class AcknowledgeInvoiceDto {
  @ApiPropertyOptional({ example: 'Invoice received. Bank details verified.' })
  @IsOptional()
  @IsString()
  accountantNotes?: string;
}

export class ApproveInvoiceDto {
  @ApiPropertyOptional({ example: 'Approved as per training agreement dated 2024-01-01' })
  @IsOptional()
  @IsString()
  managerNotes?: string;
}

export class RejectInvoiceDto {
  @ApiProperty({ example: 'Invoice amount does not match the training agreement.' })
  @IsString()
  reason: string;
}

export class RevisionRequiredDto {
  @ApiProperty({ example: 'PAN number missing. Please add your PAN in the invoice.' })
  @IsString()
  revisionNotes: string;
}

export class ProcessPaymentDto {
  @ApiProperty({ example: '20240115123456789', description: 'UTR / Transaction Reference Number' })
  @IsString()
  paymentReference: string;

  @ApiProperty({ example: '2024-01-20', description: 'Actual date of payment' })
  @IsDateString()
  paymentDate: string;

  @ApiPropertyOptional({ example: 'Payment processed via NEFT' })
  @IsOptional()
  @IsString()
  accountantNotes?: string;
}

export class InvoiceFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  trainerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  financialYear?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fromDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  toDate?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  limit?: number = 20;
}
