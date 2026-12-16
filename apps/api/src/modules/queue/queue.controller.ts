import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUserContext } from '../shared/utils/tenant-scope.util';
import {
  CreateCounterDto,
  IssueTicketDto,
  QueueStatsQueryDto,
  QueueWaitingQueryDto,
  UpdateCounterStatusDto,
} from './dto/queue.dto';
import { QueueService } from './queue.service';

@ApiTags('Queue')
@ApiBearerAuth()
@Controller('queue')
export class QueueController {
  constructor(private readonly service: QueueService) {}

  @Post('issue')
  @Roles('reception_officer', 'mesob_admin', 'super_admin')
  @ApiOperation({ summary: 'Issue a queue ticket' })
  issueTicket(
    @Body() dto: IssueTicketDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.issueTicket(dto, user);
  }

  @Get('counters')
  @Roles(
    'super_admin',
    'mesob_admin',
    'mesob_manager',
    'institution_admin',
    'queue_officer',
    'service_officer',
    'reception_officer',
  )
  @ApiOperation({ summary: 'List active service counters permitted for caller' })
  getCounters(@CurrentUser() user: AuthenticatedUserContext) {
    return this.service.getCounters(user, false);
  }

  @Post('counters')
  @Roles('super_admin', 'mesob_admin', 'institution_admin')
  @ApiOperation({ summary: 'Create a service counter' })
  createCounter(
    @Body() dto: CreateCounterDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.createCounter(dto, user);
  }

  @Patch('counters/:id/status')
  @Roles('super_admin', 'mesob_admin', 'institution_admin')
  @ApiOperation({ summary: 'Update service counter status or active flag' })
  updateCounterStatus(
    @Param('id') id: string,
    @Body() dto: UpdateCounterStatusDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.updateCounterStatus(id, dto, user);
  }

  @Public()
  @Get('display')
  @ApiOperation({ summary: 'Get redacted live queue display board snapshot' })
  getDisplayBoard(@Query() query: QueueWaitingQueryDto) {
    return this.service.getDisplayBoard(query.institutionId);
  }

  @Public()
  @Get('waiting')
  @ApiOperation({ summary: 'Get waiting list (display board)' })
  getWaiting(@Query() query: QueueWaitingQueryDto) {
    return this.service.getWaitingList(query.serviceId, query.institutionId);
  }

  @Post('call-next/:counterId')
  @Roles('queue_officer', 'mesob_admin', 'super_admin')
  @ApiOperation({ summary: 'Call next ticket for a counter' })
  callNext(
    @Param('counterId') counterId: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.callNext(counterId, user);
  }

  @Put(':id/start')
  @Roles('queue_officer', 'mesob_admin', 'super_admin')
  startService(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.startService(id, user);
  }

  @Put(':id/complete')
  @Roles('queue_officer', 'mesob_admin', 'super_admin')
  completeService(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.completeService(id, user);
  }

  @Put(':id/no-show')
  @Roles('queue_officer', 'mesob_admin', 'super_admin')
  noShow(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.noShow(id, user);
  }

  @Public()
  @Get('stats')
  @ApiOperation({ summary: 'Get daily queue statistics' })
  getStats(@Query() query: QueueStatsQueryDto) {
    return this.service.getDailyStats(query.date);
  }
}
