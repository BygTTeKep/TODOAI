import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthController } from './health.controller.js';
import { TasksModule } from './tasks/tasks.module.js';

@Module({
  imports: [DatabaseModule, AuthModule, TasksModule],
  controllers: [HealthController],
})
export class AppModule {}
