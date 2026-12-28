import { Injectable, NotFoundException } from '@nestjs/common';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { promisify } from 'util';
import { gunzip } from 'zlib';

const unzip = promisify(gunzip);
const ID = /^[A-Za-z0-9_]{1,60}$/;
/** Uma tela usa no máximo umas 20 cenas; o limite evita pedir o acervo inteiro de uma vez. */
export const MAX_SCENES = 40;

/** Imagens das atividades de Para a vida, geradas no build (scripts/lesson-media.mjs, ADR 0021). */
@Injectable()
export class LessonMediaService {
  // dist/lesson-media -> backend/midia (o mesmo caminho a partir de src/, nos testes)
  private readonly dir = join(__dirname, '../../midia');

  /** Várias cenas de uma vez: { id: svg }. As que não existem ficam de fora. */
  async scenes(ids: string[]): Promise<Record<string, string>> {
    const wanted = [...new Set(ids)].filter((id) => ID.test(id)).slice(0, MAX_SCENES);
    const out: Record<string, string> = {};
    await Promise.all(wanted.map(async (id) => {
      const gz = await this.read('scenes', id);
      if (gz) out[id] = JSON.parse((await unzip(gz)).toString('utf8'));
    }));
    return out;
  }

  /** Simulador já comprimido: os maiores têm 2,5 MB de texto e viajam com menos de 500 KB. */
  async simulator(id: string): Promise<Buffer> {
    const gz = ID.test(id) ? await this.read('simulators', id) : null;
    if (!gz) throw new NotFoundException('Simulador não encontrado');
    return gz;
  }
  unzip(gz: Buffer): Promise<Buffer> { return unzip(gz); }

  private read(kind: 'scenes' | 'simulators', id: string): Promise<Buffer | null> {
    return readFile(join(this.dir, kind, `${id}.gz`)).catch((e: NodeJS.ErrnoException) => { if (e.code === 'ENOENT') return null; throw e; });
  }
}
