import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Roles } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MAX_DOCUMENT_BYTES, UploadedDocumentFile } from '../../common/utils/file-upload.util';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUserContext } from '../shared/utils/tenant-scope.util';
import { ApplicationsService } from './applications.service';
import {
  CitizenApplicationsQueryDto,
  CreateApplicationDto,
  StaffApplicationsQueryDto,
  UpdateApplicationStatusDto,
  UploadApplicationDocumentDto,
} from './dto/applications.dto';

@ApiTags('Applications')
@ApiBearerAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(
    private readonly service: ApplicationsService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('my')
  @Roles('citizen')
  @ApiOperation({ summary: 'Get my applications (citizen)' })
  async myApplications(
    @CurrentUser() user: AuthenticatedUserContext,
    @Query() query: CitizenApplicationsQueryDto,
  ) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      throw new ForbiddenException('Citizen profile required');
    }
    return this.service.findMine(profile.id, query);
  }

  @Get('my/:id')
  @Roles('citizen')
  @ApiOperation({ summary: 'Get one of my applications (citizen)' })
  async myApplication(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
  ) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      throw new ForbiddenException('Citizen profile required');
    }
    return this.service.findOne(id, profile.id);
  }

  @Post()
  @Roles('citizen')
  @ApiOperation({ summary: 'Create new application' })
  async create(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body() dto: CreateApplicationDto,
  ) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      throw new ForbiddenException('Citizen profile required');
    }
    return this.service.create(profile.id, dto, user);
  }

  @Put(':id/submit')
  @Roles('citizen')
  @ApiOperation({ summary: 'Submit application' })
  async submit(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
  ) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      throw new ForbiddenException('Citizen profile required');
    }
    return this.service.submit(id, profile.id, user.id);
  }

  @Post(':id/documents')
  @Roles('citizen')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_DOCUMENT_BYTES, files: 1 },
    }),
  )
  @ApiOperation({ summary: 'Upload supporting document for draft/resubmittable application' })
  async uploadDocument(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
    @UploadedFile() file: UploadedDocumentFile,
    @Body() body: UploadApplicationDocumentDto,
  ) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      throw new ForbiddenException('Citizen profile required');
    }
    return this.service.uploadDocument(id, profile.id, user.id, file, body.documentType);
  }

  @Delete(':id/documents/:docId')
  @Roles('citizen')
  @ApiOperation({ summary: 'Delete uploaded supporting document while editable' })
  async deleteDocument(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
    @Param('docId') docId: string,
  ) {
    const profile = await this.prisma.citizenProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      throw new ForbiddenException('Citizen profile required');
    }
    return this.service.deleteDocument(id, docId, profile.id, user.id);
  }

  @Get(':id/documents/:docId')
  @Roles(
    'citizen',
    'super_admin',
    'mesob_admin',
    'mesob_manager',
    'institution_admin',
    'service_officer',
  )
  @ApiOperation({ summary: 'Download authorized supporting document securely' })
  async downloadDocument(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
    @Param('docId') docId: string,
    @Res() res: Response,
  ) {
    const doc = await this.service.getAuthorizedDocument(id, docId, user);
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Length', String(doc.fileSize));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${doc.fileName.replace(/"/g, '')}"`,
    );
    res.send(doc.buffer);
  }

  @Get()
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'service_officer')
  @ApiOperation({ summary: 'List all applications (staff)' })
  findAll(
    @Query() query: StaffApplicationsQueryDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.findAll(query, user);
  }

  @Get(':id')
  @Roles('super_admin', 'mesob_admin', 'mesob_manager', 'institution_admin', 'service_officer')
  @ApiOperation({ summary: 'Get application detail for staff review' })
  findOneForStaff(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.findOneForStaff(id, user);
  }

  @Put(':id/status')
  @Roles('super_admin', 'mesob_admin', 'institution_admin', 'service_officer')
  @ApiOperation({ summary: 'Update application status (staff)' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationStatusDto,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.service.updateStatus(id, dto, user);
  }
}
