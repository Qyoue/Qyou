import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module.js';
import { AssistantEligibilityGuard } from './eligibility.guard.js';
import { AssistantEligibilityService } from './assistant-eligibility.service.js';
import { AssistantsAdminController } from './assistants.admin.controller.js';
import { AssistantsAdminService } from './assistants.admin.service.js';
import { AssistantsController } from './assistants.controller.js';
import { AssistantsPublicController } from './assistants.public.controller.js';
import { AssistantsPublicService } from './assistants-public.service.js';
import { AssistantsService } from './assistants.service.js';

@Module({
  imports: [AdminModule],
  // `assistants/me` must be registered before the public `assistants/:slug` route.
  controllers: [AssistantsController, AssistantsPublicController, AssistantsAdminController],
  providers: [
    AssistantsService,
    AssistantsPublicService,
    AssistantsAdminService,
    AssistantEligibilityService,
    AssistantEligibilityGuard,
  ],
  exports: [AssistantEligibilityService, AssistantEligibilityGuard],
})
export class AssistantsModule {}
