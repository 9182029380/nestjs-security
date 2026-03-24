import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './notification.entity';
import { User } from '../users/user.entity';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private notifRepository: Repository<Notification>,
  ) {}

  async create(data: {
    recipientId: string;
    senderId?: string;
    type: NotificationType;
    title: string;
    message: string;
    invoiceId?: string;
    invoiceNumber?: string;
    emailSent?: boolean;
  }): Promise<Notification> {
    const notif = this.notifRepository.create(data);
    return this.notifRepository.save(notif);
  }

  async getMyNotifications(userId: string, page = 1, limit = 20) {
    const [items, total] = await this.notifRepository.findAndCount({
      where: { recipientId: userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const unreadCount = await this.notifRepository.count({
      where: { recipientId: userId, isRead: false },
    });

    return {
      message: 'Notifications fetched',
      data: {
        items,
        total,
        unreadCount,
        page,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async markAsRead(notifId: string, userId: string) {
    await this.notifRepository.update(
      { id: notifId, recipientId: userId },
      { isRead: true, readAt: new Date() },
    );
    return { message: 'Marked as read' };
  }

  async markAllAsRead(userId: string) {
    await this.notifRepository.update(
      { recipientId: userId, isRead: false },
      { isRead: true, readAt: new Date() },
    );
    return { message: 'All notifications marked as read' };
  }
}
