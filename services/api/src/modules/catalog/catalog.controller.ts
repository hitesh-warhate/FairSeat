import { Controller, Get, Param, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller('events')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  list(@Query('category') category?: string, @Query('city') city?: string, @Query('q') q?: string) {
    return this.catalog.list({ category, city, q });
  }

  @Get(':slug')
  detail(@Param('slug') slug: string, @Query('city') city?: string) {
    return this.catalog.detail(slug, city);
  }
}
