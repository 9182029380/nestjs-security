import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { User } from '../users/user.entity';
import { Role } from '../common/enums';
import {
  RegisterDto,
  LoginDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
} from './dto/auth.dto';
import { MailService } from '../notifications/mail.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private configService: ConfigService,
    private mailService: MailService,
  ) {}

  // ─── Validate User (used by LocalStrategy) ────────────────────────────────
  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: { email: email.toLowerCase() },
    });

    if (!user) return null;

    if (!user.isActive) {
      throw new UnauthorizedException('Your account has been deactivated. Contact admin.');
    }

    const isPasswordValid = await user.validatePassword(password);
    if (!isPasswordValid) return null;

    return user;
  }

  // ─── Register (Trainer only) ──────────────────────────────────────────────
  async register(registerDto: RegisterDto) {
    const existingUser = await this.userRepository.findOne({
      where: { email: registerDto.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictException('An account with this email already exists. Please login.');
    }

    // Validate: if GST registered, GSTIN must be provided
    if (registerDto.isGstRegistered && !registerDto.gstin) {
      throw new BadRequestException('GSTIN is required when GST registration is enabled.');
    }

    const user = this.userRepository.create({
      ...registerDto,
      email: registerDto.email.toLowerCase(),
      role: Role.TRAINER, // Only trainers self-register
      emailVerified: false,
      emailVerificationToken: crypto.randomBytes(32).toString('hex'),
    });

    await this.userRepository.save(user);

    // Send welcome email
    try {
      await this.mailService.sendWelcomeEmail(user);
    } catch (err) {
      this.logger.warn(`Failed to send welcome email to ${user.email}: ${err.message}`);
    }

    const { password, resetToken, emailVerificationToken, ...result } = user as any;
    return {
      message: 'Registration successful! You can now login.',
      data: result,
    };
  }

  // ─── Login ────────────────────────────────────────────────────────────────
  async login(user: User) {
    // Update last login
    await this.userRepository.update(user.id, { lastLogin: new Date() });

    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '30d'),
    });

    const { password, resetToken, emailVerificationToken, ...userResult } = user as any;

    return {
      message: 'Login successful',
      data: {
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        expiresIn: this.configService.get<string>('JWT_EXPIRES_IN', '7d'),
        user: userResult,
      },
    };
  }

  // ─── Refresh Token ────────────────────────────────────────────────────────
  async refreshToken(token: string) {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      const user = await this.userRepository.findOne({
        where: { id: payload.sub, isActive: true },
      });

      if (!user) throw new UnauthorizedException('User not found.');

      const newPayload = { sub: user.id, email: user.email, role: user.role };
      const accessToken = this.jwtService.sign(newPayload);

      return {
        message: 'Token refreshed',
        data: { accessToken, tokenType: 'Bearer' },
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }
  }

  // ─── Forgot Password ──────────────────────────────────────────────────────
  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const { email } = forgotPasswordDto;
    const user = await this.userRepository.findOne({
      where: { email: email.toLowerCase() },
    });

    // Security: always return same message whether user exists or not
    const genericMessage = 'If this email is registered, a password reset link has been sent.';

    if (!user || !user.isActive) {
      return { message: genericMessage };
    }

    // Generate reset token (valid for 1 hour)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.userRepository.update(user.id, {
      resetToken: hashedToken,
      resetTokenExpiry: expiry,
    });

    try {
      await this.mailService.sendPasswordResetEmail(user, resetToken);
      this.logger.log(`Password reset email sent to ${user.email}`);
    } catch (err) {
      this.logger.error(`Failed to send reset email: ${err.message}`);
      // Reset the token if email fails
      await this.userRepository.update(user.id, {
        resetToken: null,
        resetTokenExpiry: null,
      });
      throw new BadRequestException('Failed to send reset email. Please try again later.');
    }

    return { message: genericMessage };
  }

  // ─── Reset Password ───────────────────────────────────────────────────────
  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    const { token, newPassword } = resetPasswordDto;

    // Hash the incoming token to compare with stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await this.userRepository
      .createQueryBuilder('user')
      .where('user.resetToken = :token', { token: hashedToken })
      .andWhere('user.resetTokenExpiry > :now', { now: new Date() })
      .getOne();

    if (!user) {
      throw new BadRequestException('Invalid or expired reset token. Please request a new one.');
    }

    // Update password and clear token
    user.password = newPassword; // Will be hashed by @BeforeUpdate hook
    user.resetToken = null;
    user.resetTokenExpiry = null;
    await this.userRepository.save(user);

    try {
      await this.mailService.sendPasswordChangedEmail(user);
    } catch (err) {
      this.logger.warn(`Failed to send password changed email: ${err.message}`);
    }

    return { message: 'Password reset successfully. You can now login with your new password.' };
  }

  // ─── Change Password (logged in user) ────────────────────────────────────
  async changePassword(userId: string, changePasswordDto: ChangePasswordDto) {
    const { currentPassword, newPassword } = changePasswordDto;

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found.');

    const isCurrentValid = await user.validatePassword(currentPassword);
    if (!isCurrentValid) {
      throw new BadRequestException('Current password is incorrect.');
    }

    if (currentPassword === newPassword) {
      throw new BadRequestException('New password must be different from current password.');
    }

    user.password = newPassword;
    await this.userRepository.save(user);

    return { message: 'Password changed successfully.' };
  }

  // ─── Get Profile ──────────────────────────────────────────────────────────
  async getProfile(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found.');

    const { password, resetToken, emailVerificationToken, ...result } = user as any;
    return { message: 'Profile fetched', data: result };
  }
}
