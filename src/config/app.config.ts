export default () => ({
  port: parseInt(process.env.APP_PORT, 10) || 3000,
  environment: process.env.APP_ENV || 'development',
  appUrl: process.env.APP_URL || 'http://localhost:3000',

  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    username: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || 'root',
    name: process.env.DB_NAME || 'fintech_dashboard',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'default-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-change-me',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },

  mail: {
    host: process.env.MAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.MAIL_PORT, 10) || 587,
    user: process.env.MAIL_USER || '',
    pass: process.env.MAIL_PASS || '',
    from: process.env.MAIL_FROM || 'noreply@fintechdashboard.com',
  },

  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@fintechdashboard.com',
    password: process.env.ADMIN_PASSWORD || 'Admin@123456',
    name: process.env.ADMIN_NAME || 'System Admin',
  },

  accountant: {
    email: process.env.ACCOUNTANT_EMAIL || 'accountant@fintechdashboard.com',
    password: process.env.ACCOUNTANT_PASSWORD || 'Account@123456',
    name: process.env.ACCOUNTANT_NAME || 'Chief Accountant',
  },

  throttle: {
    ttl: parseInt(process.env.THROTTLE_TTL, 10) || 60,
    limit: parseInt(process.env.THROTTLE_LIMIT, 10) || 10,
  },
});
