import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { type JwtPayload } from '../common/interfaces/auth-payload.interface';
import { FeedbackService } from './feedback.service';
import {
  FeedbackCreatedDto,
  CreateFeedbackDto,
} from './dto/create-feedback.dto';

@UseGuards(JwtAuthGuard, ThrottlerGuard)
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  // 5 par minute : un double tap ou un bouton qui boucle ne remplit pas la
  // table, un grimpeur qui envoie plusieurs retours n'est pas gêné.
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post()
  async create(
    @Body() dto: CreateFeedbackDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<FeedbackCreatedDto> {
    return this.feedbackService.create(user.userId, dto);
  }
}
