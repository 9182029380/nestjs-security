import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { Role } from '../common/enums';
import * as bcrypt from 'bcryptjs';

export class CreateStaffDto {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: Role.MANAGER; // Admin can only create managers via API; accountant is seeded
}

export class UpdateProfileDto {
  fullName?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  bankAccountNumber?: string;
  bankName?: string;
  bankBranch?: string;
  ifscCode?: string;
  accountHolderName?: string;
  upiId?: string;
  preferredPaymentMode?: string;
  gstin?: string;
  isGstRegistered?: boolean;
  msmeRegistered?: boolean;
  msmeNumber?: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async findAll(role?: Role, page = 1, limit = 20) {
    const qb = this.userRepository.createQueryBuilder('user').orderBy('user.createdAt', 'DESC');
    if (role) qb.where('user.role = :role', { role });

    const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      message: 'Users fetched',
      data: { items, total, page, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found.');
    return { message: 'User fetched', data: user };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found.');

    // Validate GSTIN if GST registration is being enabled
    if (dto.isGstRegistered && !dto.gstin && !user.gstin) {
      throw new BadRequestException('GSTIN is required when enabling GST registration.');
    }

    Object.assign(user, dto);
    await this.userRepository.save(user);

    const { password, resetToken, ...result } = user as any;
    return { message: 'Profile updated successfully.', data: result };
  }

  async toggleUserStatus(userId: string, adminId: string) {
    if (userId === adminId) {
      throw new BadRequestException('You cannot deactivate your own account.');
    }
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found.');

    user.isActive = !user.isActive;
    await this.userRepository.save(user);

    return {
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
      data: { id: user.id, isActive: user.isActive },
    };
  }

  async createManager(dto: CreateStaffDto) {
    const existing = await this.userRepository.findOne({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already exists.');

    const user = this.userRepository.create({
      ...dto,
      role: Role.MANAGER,
      emailVerified: true,
      country: 'India',
      tdsApplicable: false,
    });
    await this.userRepository.save(user);

    const { password, ...result } = user as any;
    return { message: 'Manager account created.', data: result };
  }

  async getTrainersList() {
    const trainers = await this.userRepository.find({
      where: { role: Role.TRAINER },
      select: ['id', 'fullName', 'email', 'phone', 'panNumber', 'isActive', 'createdAt'],
      order: { fullName: 'ASC' },
    });
    return { message: 'Trainers list', data: trainers };
  }
}
