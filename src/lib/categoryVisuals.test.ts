import { describe, expect, it } from 'vitest';
import { sanitizeCategoryIcon, sanitizeCategoryImageUrl } from './categoryVisuals';

describe('visuels de catégories (§4.2)', () => {
  it('icône : conserve l’emoji et retire les espaces', () => {
    expect(sanitizeCategoryIcon('  🚗  ')).toBe('🚗');
    expect(sanitizeCategoryIcon('🏍️')).toBe('🏍️');
    expect(sanitizeCategoryIcon('   ')).toBe('');
    expect(sanitizeCategoryIcon('')).toBe('');
  });

  it('icône : tronque à 16 points de code sans casser les caractères', () => {
    const out = sanitizeCategoryIcon('🚗'.repeat(20));
    expect([...out]).toHaveLength(16);
    expect(out).toBe('🚗'.repeat(16));
    const ascii = sanitizeCategoryIcon('abcdefghijklmnopqrst');
    expect(ascii).toBe('abcdefghijklmnop');
  });

  it('image : accepte https, http et chemins locaux', () => {
    expect(sanitizeCategoryImageUrl('https://example.com/coupe.jpg')).toBe(
      'https://example.com/coupe.jpg',
    );
    expect(sanitizeCategoryImageUrl('http://example.com/a.jpg')).toBe('http://example.com/a.jpg');
    expect(sanitizeCategoryImageUrl('/images/suv.jpg')).toBe('/images/suv.jpg');
    expect(sanitizeCategoryImageUrl('  https://example.com/b.jpg  ')).toBe(
      'https://example.com/b.jpg',
    );
  });

  it('image : refuse data:, javascript: et tout préfixe non sûr', () => {
    expect(sanitizeCategoryImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe('');
    expect(sanitizeCategoryImageUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeCategoryImageUrl('ftp://example.com/a.jpg')).toBe('');
    expect(sanitizeCategoryImageUrl('example.com/sans-scheme.jpg')).toBe('');
    expect(sanitizeCategoryImageUrl('')).toBe('');
  });

  it('image : tronque à 500 caractères avant le contrôle de préfixe', () => {
    const long = `https://example.com/${'a'.repeat(600)}`;
    const out = sanitizeCategoryImageUrl(long);
    expect(out).toHaveLength(500);
    expect(out.startsWith('https://')).toBe(true);
  });
});
