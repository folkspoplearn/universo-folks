import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { execFileSync } from 'child_process';
import { LessonMediaService, MAX_SCENES } from './lesson-media.service';

const root = join(__dirname, '../../..');
const content = join(root, 'conteudo/vida');
const media = join(__dirname, '../../midia');

/** nomes de cena e de simulador usados pelas telas das aulas */
function used(o: unknown, out: { scenes: Set<string>; sims: Set<string> }) {
  if (Array.isArray(o)) o.forEach((v) => used(v, out));
  else if (o && typeof o === 'object') {
    const w = (o as any).widget;
    if (w?.type === 'SIM' && w.sim !== 'e_kwh') out.sims.add(w.sim);
    if (w?.type === 'CENA') for (const r of w.rounds) [r.ini, ...r.opts.map((x: unknown[]) => x[1])].forEach((id) => out.scenes.add(id));
    Object.values(o).forEach((v) => used(v, out));
  }
  return out;
}

describe('imagens das aulas', () => {
  const s = new LessonMediaService();
  beforeAll(() => { execFileSync('node', [join(root, 'backend/scripts/lesson-media.mjs')]); }, 60_000);

  it('toda cena e todo simulador das aulas de Para a vida têm imagem', () => {
    const out = { scenes: new Set<string>(), sims: new Set<string>() };
    for (const f of readdirSync(content).filter((x) => x.endsWith('.json'))) used(JSON.parse(readFileSync(join(content, f), 'utf8')), out);
    expect(out.scenes.size).toBeGreaterThan(1000);
    expect([...out.scenes].filter((id) => !existsSync(join(media, 'scenes', `${id}.gz`)))).toEqual([]);
    expect([...out.sims].filter((id) => !existsSync(join(media, 'simulators', `${id}.gz`)))).toEqual([]);
  }, 60_000);

  it('entrega só o que existe e nunca sai da pasta', async () => {
    const out = await s.scenes(['vco_t0', 'nao_existe', '../../package', 'vco_t0']);
    expect(Object.keys(out)).toEqual(['vco_t0']);
    expect(out.vco_t0).toMatch(/^<svg/);
    await expect(s.simulator('../scenes/vco_t0')).rejects.toThrow('Simulador não encontrado');
    const sim = JSON.parse((await s.unzip(await s.simulator('vco_pin'))).toString());
    expect(sim.frames['0,0'].big.value).toBe('30 litros');
  });

  it('limita quantas cenas vêm por pedido', async () => {
    const ids = readdirSync(join(media, 'scenes')).slice(0, MAX_SCENES + 10).map((f) => f.replace('.gz', ''));
    expect(Object.keys(await s.scenes(ids))).toHaveLength(MAX_SCENES);
  });
});
