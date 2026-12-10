import { ageOn } from './auth.service';

describe('ageOn (idade para a regra de menores de 12)', () => {
  const now = new Date('2026-12-10T15:00:00.000Z');
  it('conta a idade completa, considerando se já fez aniversário no ano', () => {
    expect(ageOn('2014-12-10', now)).toBe(12);
    expect(ageOn('2014-12-11', now)).toBe(11);
    expect(ageOn('2000-01-01', now)).toBe(26);
  });
  it('usa o dia de São Paulo (à noite em UTC ainda é o dia anterior no Brasil)', () => {
    expect(ageOn('2014-12-11', new Date('2026-12-11T02:00:00.000Z'))).toBe(11);
  });
});
