import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUserContext } from '../shared/utils/tenant-scope.util';
import { AppointmentsService } from './appointments.service';
import {
  CitizenAppointmentsQueryDto,
  CreateAppointmentDto,
  StaffAppointmentsQueryDto,
  UpdateAppointmentStatusDto,
} from './dto/appointments.dto';

@ApiTags('Appointments')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(
    private readonly service: AppointmentsService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('my')
  @Roles('citizen')
  @ApiOperation({ summary: 'Get authenticated citizen appointments' })
  async findMine(
    @CurrentUser() user: AuthenticatedUserContext,
    @Query() query: CitizenAppointmentsQueryDto,
  ) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      throw new ForbiddenException('Citizen profile required');
    }
    return this.service.findMine(profile.id, query);
  }

  @Post()
  @Roles('citizen')
  @ApiOperation({ summary: 'Book a new appointment slot' })
  async create(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body() dto: CreateAppointmentDto,
  ) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      throw new ForbiddenException('Citizen profile required');
    }
    return this.service.create(profile.id, dto, user);
  }

  @Put(':id/cancel')
  @Roles('citizen')
  @ApiOperation({ summary: 'Cancel own appointment' })
  async cancelMine(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
  ) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      throw new ForbiddenException('Citizen profile required');
    }
    return this.service.cancelMine(id, profile.id, user.id);
  }

  @Get()
  @Roles(
    'super_admin',
    'mesob_admin',
    'mesob_manager',
    'institution_admin',
    'reception_officer',
    'service_officer',
  )
  @ApiOperation({ summary: 'List appointments (staff scoped)' })
  findAll(
    @Query() query: StaffAppointmentsQueryDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.findAll(query, user);
  }

  @Put(':id/status')
  @Roles(
    'super_admin',
    'mesob_admin',
    'institution_admin',
    'reception_officer',
    'service_officer',
  )
  @ApiOperation({ summary: 'Update appointment status (staff scoped)' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateAppointmentStatusDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.updateStatus(id, dto, user);
  }
}
