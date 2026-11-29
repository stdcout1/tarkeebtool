import { describe, expect, it } from 'vitest';
import { fill, templateSlots } from '../src/project/fill.ts';

describe('fill: wording templates', () => {
  it('replaces slots', () => {
    expect(fill('{word} = {label}.', { word: 'زَيْدٌ', label: 'مبتدأ' })).toBe('زَيْدٌ = مبتدأ.');
  });

  it('keeps a bracketed part only when every slot in it has a value', () => {
    const t = '{kind}[ {necessity}][ تقديره {text}]';
    expect(fill(t, { kind: 'ضمير مستتر', necessity: 'وجوبا', text: 'أنا' })).toBe(
      'ضمير مستتر وجوبا تقديره أنا',
    );
    expect(fill(t, { kind: 'محذوف', text: 'اذكر' })).toBe('محذوف تقديره اذكر');
    expect(fill(t, { kind: 'محذوف', necessity: '', text: null })).toBe('محذوف');
    expect(fill('The {head}[ along with its {rest}]', { head: 'فعل', rest: '' })).toBe('The فعل');
  });

  it('nests brackets: the outer part falls with its own slots, not with an inner one', () => {
    const t = '{role}[ of the {of}[ ({gloss})]]';
    expect(fill(t, { role: 'خبر', of: 'مبتدأ', gloss: 'Subject' })).toBe(
      'خبر of the مبتدأ (Subject)',
    );
    expect(fill(t, { role: 'خبر', of: 'مبتدأ' })).toBe('خبر of the مبتدأ');
    expect(fill(t, { role: 'خبر', gloss: 'Subject' })).toBe('خبر');
  });

  it('outside brackets an empty slot leaves a gap and the rest stays', () => {
    expect(fill('{parts}.', {})).toBe('.');
  });

  it('leaves round brackets and guillemets alone, and survives an unclosed slot', () => {
    expect(fill('«{s}» ({c})', { s: 'في الدار', c: 'اسم' })).toBe('«في الدار» (اسم)');
    expect(fill('a {b', { b: 'x' })).toBe('a {b');
  });

  it('lists the slots a template uses', () => {
    expect(templateSlots('{lead} «{surface}»[ {attach}][ {rest}].')).toEqual([
      'lead',
      'surface',
      'attach',
      'rest',
    ]);
  });
});
