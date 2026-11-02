import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Connected to PostgreSQL database successfully.');
    } catch (error: any) {
      this.logger.warn(`Could not connect to PostgreSQL database: ${error.message}. Running in offline database mode.`);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
