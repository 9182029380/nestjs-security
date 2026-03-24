import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
import {User} from "@/users/user.entity";
import {Role} from "@/common/enums";


dotenv.config();

const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'fintech_dashboard',
  entities: [User],
  synchronize: true,
  charset: 'utf8mb4',
});

async function seed() {
  console.log('🌱 Starting database seed...');

  await AppDataSource.initialize();
  const userRepo = AppDataSource.getRepository(User);

  const seedUsers = [
    {
      fullName: process.env.ADMIN_NAME || 'System Admin',
      email: process.env.ADMIN_EMAIL || 'admin@fintechdashboard.com',
      password: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@123456', 12),
      role: Role.ADMIN,
      phone: '9000000001',
      panNumber: 'AAAAA0000A',
      addressLine1: 'Fintech House, Hitech City',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
      isActive: true,
      emailVerified: true,
      tdsApplicable: false,
    },
    {
      fullName: process.env.ACCOUNTANT_NAME || 'Chief Accountant',
      email: process.env.ACCOUNTANT_EMAIL || 'accountant@fintechdashboard.com',
      password: await bcrypt.hash(process.env.ACCOUNTANT_PASSWORD || 'Account@123456', 12),
      role: Role.ACCOUNTANT,
      phone: '9000000002',
      panNumber: 'BBBBB0000B',
      addressLine1: 'Fintech House, Hitech City',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
      isActive: true,
      emailVerified: true,
      tdsApplicable: false,
    },
    {
      fullName: 'Training Manager',
      email: 'manager@fintechdashboard.com',
      password: await bcrypt.hash('Manager@123456', 12),
      role: Role.MANAGER,
      phone: '9000000003',
      panNumber: 'CCCCC0000C',
      addressLine1: 'Fintech House, Hitech City',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
      isActive: true,
      emailVerified: true,
      tdsApplicable: false,
    },
  ];

  for (const userData of seedUsers) {
    const existing = await userRepo.findOne({ where: { email: userData.email } });

    if (existing) {
      console.log(`  ⚠️  User already exists: ${userData.email} (${userData.role}) — skipping`);
      continue;
    }

    // Bypass the @BeforeInsert hash since we already hashed above
    const user = userRepo.create(userData);
    // Directly set the pre-hashed password to avoid double-hashing
    await userRepo
      .createQueryBuilder()
      .insert()
      .into(User)
      .values(userData)
      .execute();

    console.log(`  ✅ Created: ${userData.email} (${userData.role})`);
  }

  console.log('\n📋 Seeded Credentials:');
  console.log('─'.repeat(60));
  console.log(`  ADMIN      | ${process.env.ADMIN_EMAIL || 'admin@fintechdashboard.com'} | ${process.env.ADMIN_PASSWORD || 'Admin@123456'}`);
  console.log(`  ACCOUNTANT | ${process.env.ACCOUNTANT_EMAIL || 'accountant@fintechdashboard.com'} | ${process.env.ACCOUNTANT_PASSWORD || 'Account@123456'}`);
  console.log(`  MANAGER    | manager@fintechdashboard.com | Manager@123456`);
  console.log('─'.repeat(60));
  console.log('\n✅ Seed complete!\n');

  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
