import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { DatabaseModule } from '../database.module';
import { SubmissionController } from './submission.controller';
import { SubmissionService } from './submission.service';
import { SubmitExamHandler } from './handlers/submit-exam.handler';
import { StartExamHandler } from './handlers/start.handler';
import { SubmissionTimerGateway } from './submission-timer.gateway';

@Module({
  imports: [DatabaseModule, CqrsModule],
  controllers: [SubmissionController],
  providers: [
    SubmissionService,
    StartExamHandler,
    SubmitExamHandler,
    SubmissionTimerGateway,
  ],
  exports: [SubmissionService],
})
export class SubmissionModule {}
