import { Controller, Get, Post, Put, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { QueueService } from './queue.service';
import { Public, Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Queue')
@ApiBearerAuth()
@Controller('queue')
export class QueueController {
  constructor(private service: QueueService) {}

  @Post('issue')
  @Roles('reception_officer', 'mesob_admin', 'super_admin')
  @ApiOperation({ summary: 'Issue a queue ticket' })
  issueTicket(@Body() dto: any) {
    return this.service.issueTicket(dto);
  }

  @Public()
  @Get('waiting')
  @ApiOperation({ summary: 'Get waiting list (display board)' })
  getWaiting(@Query('serviceId') serviceId: string, @Query('institutionId') institutionId: string) {
    return this.service.getWaitingList(serviceId, institutionId);
  }

  @Post('call-next/:counterId')
  @Roles('queue_officer', 'mesob_admin', 'super_admin')
  @ApiOperation({ summary: 'Call next ticket for a counter' })
  callNext(@Param('counterId') counterId: string, @CurrentUser() user: any) {
    return this.service.callNext(counterId, user.id);
  }

  @Put(':id/start')
  @Roles('queue_officer', 'mesob_admin', 'super_admin')
  startService(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.startService(id, user.id);
  }

  @Put(':id/complete')
  @Roles('queue_officer', 'mesob_admin', 'super_admin')
  completeService(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.completeService(id, user.id);
  }

  @Put(':id/no-show')
  @Roles('queue_officer', 'mesob_admin', 'super_admin')
  noShow(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.noShow(id, user.id);
  }

  @Public()
  @Get('stats')
  @ApiOperation({ summary: 'Get daily queue statistics' })
  getStats(@Query('date') date: string) {
    return this.service.getDailyStats(date);
  }
}
