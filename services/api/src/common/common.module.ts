import { Global, Module } from '@nestjs/common';
import { AuthGuard, OptionalAuthGuard, SessionStore } from './auth';

@Global()
@Module({
  providers: [SessionStore, AuthGuard, OptionalAuthGuard],
  exports: [SessionStore, AuthGuard, OptionalAuthGuard],
})
export class CommonModule {}
