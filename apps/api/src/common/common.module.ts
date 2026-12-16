import { Global, Module } from '@nestjs/common';
import { AuditService } from './services/audit.service';
import { CsrfGuard } from './guards/csrf.guard';
import { AuditLogsController } from './controllers/audit-logs.controller';

@Global()
@Module({
  controllers: [AuditLogsController],
  providers: [AuditService, CsrfGuard],
  exports: [AuditService, CsrfGuard],
})
export class CommonModule {}
