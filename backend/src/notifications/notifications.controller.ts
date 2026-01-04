import { Controller, Get, Put, Delete, Param, UseGuards, Req } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  async getNotifications(@Req() req: any) {
    return this.notificationsService.getUserNotifications(req.user.id);
  }

  @Put(':id/read')
  async markAsRead(@Param('id') id: number, @Req() req: any) {
    return this.notificationsService.markAsRead(Number(id), req.user.id);
  }

  @Put('read-all')
  async markAllAsRead(@Req() req: any) {
    return this.notificationsService.markAllAsRead(req.user.id);
  }

  @Delete(':id')
  async deleteNotification(@Param('id') id: number, @Req() req: any) {
    return this.notificationsService.deleteNotification(Number(id), req.user.id);
  }
}