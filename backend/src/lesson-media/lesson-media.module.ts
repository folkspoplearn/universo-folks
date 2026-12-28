import { Controller, Get, Header, Module, Param, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { LessonMediaService } from './lesson-media.service';

const CACHE = 'private, max-age=3600';

/** Figuras das aulas: iguais para todos, sem dado de pessoa ou empresa. Basta estar logado. */
@ApiTags('imagens das aulas') @ApiBearerAuth()
@Controller('lesson-media')
export class LessonMediaController {
  constructor(private readonly media: LessonMediaService) {}

  @Get('scenes') @Header('Cache-Control', CACHE)
  scenes(@Query('ids') ids?: string) {
    return this.media.scenes(typeof ids === 'string' ? ids.split(',') : []);
  }

  @Get('simulators/:id')
  async simulator(@Param('id') id: string, @Req() req: Request, @Res() res: Response) {
    const gz = await this.media.simulator(id);
    const zipped = !!req.acceptsEncodings('gzip');
    res.set({ 'Cache-Control': CACHE, 'Content-Type': 'application/json; charset=utf-8', Vary: 'Accept-Encoding', ...(zipped ? { 'Content-Encoding': 'gzip' } : {}) });
    res.send(zipped ? gz : await this.media.unzip(gz));
  }
}

@Module({ controllers: [LessonMediaController], providers: [LessonMediaService] })
export class LessonMediaModule {}
