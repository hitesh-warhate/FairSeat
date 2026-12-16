/**
 * CinemaModule · P1
 * Cinema partner API adapters: live seat maps and seat confirmation with the cinema system.
 */
import { Module } from '@nestjs/common';
import { CinemaController } from './cinema.controller';
import { CinemaService } from './cinema.service';

@Module({
  controllers: [CinemaController],
  providers: [CinemaService],
  exports: [CinemaService],
})
export class CinemaModule {}
