/**
 * FanScoreModule · P2
 * Opt-in Spotify / YouTube Music OAuth and attendance history for priority access (DPDP consent).
 */
import { Module } from '@nestjs/common';
import { FanScoreController } from './fan-score.controller';
import { FanScoreService } from './fan-score.service';

@Module({
  controllers: [FanScoreController],
  providers: [FanScoreService],
  exports: [FanScoreService],
})
export class FanScoreModule {}
