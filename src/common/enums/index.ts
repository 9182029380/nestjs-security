export enum Role {
  ADMIN = 'admin',
  ACCOUNTANT = 'accountant',
  MANAGER = 'manager',
  TRAINER = 'trainer',
}

export enum InvoiceStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',          // Trainer submits
  ACKNOWLEDGED = 'acknowledged',    // Accountant acknowledges
  APPROVED = 'approved',            // Manager approves
  PAYMENT_INITIATED = 'payment_initiated', // Accountant initiates payment
  PAID = 'paid',                    // Payment done
  REJECTED = 'rejected',            // Rejected at any stage
  REVISION_REQUIRED = 'revision_required', // Needs correction (note sent)
}

export enum TaxType {
  GST = 'GST',         // If GST registered
  NO_GST = 'NO_GST',   // Below threshold / not registered
}

export enum ServiceType {
  ONLINE_TRAINING = 'online_training',
  OFFLINE_TRAINING = 'offline_training',
  WORKSHOP = 'workshop',
  CONSULTATION = 'consultation',
  MENTORSHIP = 'mentorship',
}

export enum PaymentMode {
  NEFT = 'NEFT',
  IMPS = 'IMPS',
  RTGS = 'RTGS',
  UPI = 'UPI',
}
