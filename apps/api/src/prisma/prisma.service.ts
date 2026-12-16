import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Connected to PostgreSQL database successfully.');
    } catch (error: unknown) {
      const allowMock =
        process.env.ALLOW_OFFLINE_DB_MOCK === 'true' && process.env.NODE_ENV !== 'production';
      if (allowMock) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(`Database connection skipped under non-production mock flag: ${msg}`);
        return;
      }
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
