import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { User } from '../users/user.entity';
import { Invoice } from '../invoices/invoice.entity';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('MAIL_HOST'),
      port: this.configService.get<number>('MAIL_PORT'),
      secure: false,
      auth: {
        user: this.configService.get<string>('MAIL_USER'),
        pass: this.configService.get<string>('MAIL_PASS'),
      },
    });
  }

  private async sendMail(options: nodemailer.SendMailOptions) {
    try {
      await this.transporter.sendMail({
        from: `"Fintech Dashboard" <${this.configService.get('MAIL_FROM')}>`,
        ...options,
      });
      this.logger.log(`Email sent to ${options.to}`);
    } catch (err) {
      this.logger.error(`Failed to send email to ${options.to}: ${err.message}`);
      throw err;
    }
  }

  // ─── Welcome Email ────────────────────────────────────────────────────────
  async sendWelcomeEmail(user: User) {
    await this.sendMail({
      to: user.email,
      subject: 'Welcome to Fintech Dashboard - Registration Successful',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1a237e; color: white; padding: 20px; text-align: center;">
            <h1>Fintech Dashboard</h1>
          </div>
          <div style="padding: 30px; background: #f9f9f9;">
            <h2>Welcome, ${user.fullName}!</h2>
            <p>Your trainer account has been successfully created.</p>
            <table style="width:100%; border-collapse: collapse; margin: 20px 0;">
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Name</strong></td><td style="padding:8px; border:1px solid #ddd;">${user.fullName}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Email</strong></td><td style="padding:8px; border:1px solid #ddd;">${user.email}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>PAN</strong></td><td style="padding:8px; border:1px solid #ddd;">${user.panNumber}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>GST Registered</strong></td><td style="padding:8px; border:1px solid #ddd;">${user.isGstRegistered ? 'Yes' : 'No'}</td></tr>
            </table>
            <p>You can now login and start submitting your training invoices.</p>
            <div style="background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <strong>📋 Invoice Workflow:</strong>
              <ol>
                <li>Create and submit your invoice</li>
                <li>Accountant will acknowledge receipt</li>
                <li>Manager will approve the invoice</li>
                <li>Accountant will process payment to your bank account</li>
              </ol>
            </div>
          </div>
          <div style="background: #eee; padding: 15px; text-align: center; font-size: 12px;">
            <p>TDS @ 10% u/s 194J will be deducted as applicable under Indian tax laws.</p>
          </div>
        </div>
      `,
    });
  }

  // ─── Password Reset Email ─────────────────────────────────────────────────
  async sendPasswordResetEmail(user: User, token: string) {
    const appUrl = this.configService.get<string>('APP_URL', 'http://localhost:3000');
    const resetUrl = `${appUrl}/auth/reset-password?token=${token}`;

    await this.sendMail({
      to: user.email,
      subject: 'Fintech Dashboard - Password Reset Request',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1a237e; color: white; padding: 20px; text-align: center;">
            <h1>Password Reset</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi <strong>${user.fullName}</strong>,</p>
            <p>You requested a password reset. Click the button below to reset your password.</p>
            <p>This link expires in <strong>1 hour</strong>.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" style="background:#1a237e;color:white;padding:14px 28px;text-decoration:none;border-radius:5px;font-size:16px;">
                Reset Password
              </a>
            </div>
            <p>Or copy this link: <br/><small>${resetUrl}</small></p>
            <p style="color: #777;">If you didn't request this, ignore this email.</p>
          </div>
        </div>
      `,
    });
  }

  // ─── Password Changed Confirmation ────────────────────────────────────────
  async sendPasswordChangedEmail(user: User) {
    await this.sendMail({
      to: user.email,
      subject: 'Fintech Dashboard - Password Changed Successfully',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1a237e; color: white; padding: 20px; text-align: center;">
            <h1>Password Changed</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi <strong>${user.fullName}</strong>,</p>
            <p>Your password has been changed successfully.</p>
            <p>If you did not make this change, please contact the admin immediately.</p>
          </div>
        </div>
      `,
    });
  }

  // ─── Invoice Submitted (to Accountant) ───────────────────────────────────
  async sendInvoiceSubmittedEmail(accountant: User, trainer: User, invoice: Invoice) {
    await this.sendMail({
      to: accountant.email,
      subject: `New Invoice Submitted - ${invoice.invoiceNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1a237e; color: white; padding: 20px; text-align: center;">
            <h1>New Invoice Received</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi <strong>${accountant.fullName}</strong>,</p>
            <p>A new invoice has been submitted by <strong>${trainer.fullName}</strong> and requires your acknowledgement.</p>
            <table style="width:100%; border-collapse: collapse; margin: 20px 0;">
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Invoice No.</strong></td><td style="padding:8px; border:1px solid #ddd;">${invoice.invoiceNumber}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Trainer</strong></td><td style="padding:8px; border:1px solid #ddd;">${trainer.fullName}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Client</strong></td><td style="padding:8px; border:1px solid #ddd;">${invoice.clientName}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Training Topic</strong></td><td style="padding:8px; border:1px solid #ddd;">${invoice.trainingTopic}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Base Amount</strong></td><td style="padding:8px; border:1px solid #ddd;">₹${invoice.baseAmount}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>GST Amount</strong></td><td style="padding:8px; border:1px solid #ddd;">₹${invoice.totalGstAmount}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>TDS (${invoice.tdsRate}%)</strong></td><td style="padding:8px; border:1px solid #ddd;">₹${invoice.tdsAmount}</td></tr>
              <tr style="background:#e8f5e9;"><td style="padding:8px; border:1px solid #ddd;"><strong>Net Payable</strong></td><td style="padding:8px; border:1px solid #ddd;"><strong>₹${invoice.netPayable}</strong></td></tr>
            </table>
            <p>Please login to the dashboard to acknowledge this invoice.</p>
          </div>
        </div>
      `,
    });
  }

  // ─── Invoice Acknowledged (to Trainer) ───────────────────────────────────
  async sendInvoiceAcknowledgedEmail(trainer: User, invoice: Invoice) {
    await this.sendMail({
      to: trainer.email,
      subject: `Invoice Acknowledged - ${invoice.invoiceNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #2e7d32; color: white; padding: 20px; text-align: center;">
            <h1>✅ Invoice Acknowledged</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi <strong>${trainer.fullName}</strong>,</p>
            <p>Your invoice <strong>${invoice.invoiceNumber}</strong> has been acknowledged by the accountant and is now pending manager approval.</p>
            <p><strong>Next Step:</strong> The manager will review and approve the invoice.</p>
          </div>
        </div>
      `,
    });
  }

  // ─── Invoice Approved (to Trainer & Accountant) ───────────────────────────
  async sendInvoiceApprovedEmail(recipient: User, invoice: Invoice, isTrainer: boolean) {
    await this.sendMail({
      to: recipient.email,
      subject: `Invoice Approved - ${invoice.invoiceNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1565c0; color: white; padding: 20px; text-align: center;">
            <h1>✅ Invoice Approved</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi <strong>${recipient.fullName}</strong>,</p>
            ${isTrainer
              ? `<p>Great news! Your invoice <strong>${invoice.invoiceNumber}</strong> has been approved by the manager. Payment will be processed to your bank account shortly.</p>`
              : `<p>Invoice <strong>${invoice.invoiceNumber}</strong> has been approved. Please process the payment to the trainer's bank account.</p>`
            }
            <table style="width:100%; border-collapse: collapse; margin: 20px 0;">
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Invoice No.</strong></td><td style="padding:8px; border:1px solid #ddd;">${invoice.invoiceNumber}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Net Payable</strong></td><td style="padding:8px; border:1px solid #ddd;"><strong>₹${invoice.netPayable}</strong></td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Bank</strong></td><td style="padding:8px; border:1px solid #ddd;">${invoice.bankName}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Account No.</strong></td><td style="padding:8px; border:1px solid #ddd;">${invoice.bankAccountNumber}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>IFSC</strong></td><td style="padding:8px; border:1px solid #ddd;">${invoice.ifscCode}</td></tr>
            </table>
          </div>
        </div>
      `,
    });
  }

  // ─── Invoice Rejected / Revision Required (to Trainer) ───────────────────
  async sendInvoiceRejectedEmail(trainer: User, invoice: Invoice, reason: string, isRevision: boolean) {
    const isRev = isRevision;
    await this.sendMail({
      to: trainer.email,
      subject: `Invoice ${isRev ? 'Revision Required' : 'Rejected'} - ${invoice.invoiceNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: ${isRev ? '#e65100' : '#c62828'}; color: white; padding: 20px; text-align: center;">
            <h1>${isRev ? '⚠️ Revision Required' : '❌ Invoice Rejected'}</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi <strong>${trainer.fullName}</strong>,</p>
            <p>Your invoice <strong>${invoice.invoiceNumber}</strong> ${isRev ? 'requires revision' : 'has been rejected'}.</p>
            <div style="background: #fff3e0; border-left: 4px solid #ff9800; padding: 15px; margin: 20px 0;">
              <strong>${isRev ? 'Revision Notes:' : 'Reason:'}</strong>
              <p>${reason}</p>
            </div>
            ${isRev ? '<p>Please update your invoice and resubmit.</p>' : '<p>Please contact the team if you have questions.</p>'}
          </div>
        </div>
      `,
    });
  }

  // ─── Payment Processed (to Trainer) ──────────────────────────────────────
  async sendPaymentProcessedEmail(trainer: User, invoice: Invoice) {
    await this.sendMail({
      to: trainer.email,
      subject: `Payment Processed - ${invoice.invoiceNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #2e7d32; color: white; padding: 20px; text-align: center;">
            <h1>💰 Payment Processed</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi <strong>${trainer.fullName}</strong>,</p>
            <p>Your payment for invoice <strong>${invoice.invoiceNumber}</strong> has been processed.</p>
            <table style="width:100%; border-collapse: collapse; margin: 20px 0;">
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Amount Paid</strong></td><td style="padding:8px; border:1px solid #ddd;"><strong>₹${invoice.netPayable}</strong></td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>TDS Deducted</strong></td><td style="padding:8px; border:1px solid #ddd;">₹${invoice.tdsAmount} (u/s ${invoice.tdsSection})</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>UTR/Ref No.</strong></td><td style="padding:8px; border:1px solid #ddd;">${invoice.paymentReference || 'Will be updated'}</td></tr>
              <tr><td style="padding:8px; border:1px solid #ddd;"><strong>Payment Date</strong></td><td style="padding:8px; border:1px solid #ddd;">${invoice.paymentDate}</td></tr>
            </table>
            <div style="background: #e8f5e9; border: 1px solid #4caf50; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <p><strong>Note:</strong> TDS certificate (Form 16A) will be issued at the end of the quarter. 
              You may claim TDS credit while filing your ITR.</p>
            </div>
          </div>
        </div>
      `,
    });
  }

  // ─── Missing Details Note (to Trainer) ───────────────────────────────────
  async sendMissingDetailsEmail(trainer: User, invoice: Invoice, notes: string) {
    await this.sendMail({
      to: trainer.email,
      subject: `Missing Details - Invoice ${invoice.invoiceNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #f57f17; color: white; padding: 20px; text-align: center;">
            <h1>📋 Missing Information</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi <strong>${trainer.fullName}</strong>,</p>
            <p>We noticed missing or incorrect information in your invoice <strong>${invoice.invoiceNumber}</strong>.</p>
            <div style="background: #fff8e1; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
              <strong>What needs to be fixed:</strong>
              <p>${notes}</p>
            </div>
            <p>Please login to the dashboard and update your invoice accordingly.</p>
          </div>
        </div>
      `,
    });
  }
}
