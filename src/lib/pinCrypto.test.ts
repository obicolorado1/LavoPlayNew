import { describe, expect, it } from 'vitest';
import { generatePinSalt, hashPin, isValidFiveDigitPin, verifyPin } from './pinCrypto';

describe('pinCrypto — sel et hachage', () => {
  it('generatePinSalt produit 32 caractères hexadécimaux, différents à chaque appel', () => {
    const a = generatePinSalt();
    const b = generatePinSalt();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(b).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toBe(b);
  });

  it('hashPin est déterministe, sensible au sel et trimme le PIN', async () => {
    const salt = generatePinSalt();
    const h1 = await hashPin('12345', salt);
    const h2 = await hashPin(' 12345 ', salt);
    const h3 = await hashPin('12345', generatePinSalt());
    expect(h1).toMatch(/^[0-9a-f]{64}$/);
    expect(h2).toBe(h1);
    expect(h3).not.toBe(h1);
    expect(await hashPin('12346', salt)).not.toBe(h1);
  });
});

describe('pinCrypto — vérification', () => {
  it('verifyPin accepte le bon PIN et refuse les mauvais', async () => {
    const salt = generatePinSalt();
    const hash = await hashPin('54321', salt);
    expect(await verifyPin('54321', salt, hash)).toBe(true);
    expect(await verifyPin(' 54321 ', salt, hash)).toBe(true);
    expect(await verifyPin('54322', salt, hash)).toBe(false);
    expect(await verifyPin('12345', salt, hash)).toBe(false);
    expect(await verifyPin('54321', generatePinSalt(), hash)).toBe(false);
  });

  it('verifyPin refuse tout PIN hors format 5 chiffres, même avec son hash exact', async () => {
    const salt = generatePinSalt();
    for (const bad of ['1234', '123456', '12a45', '']) {
      const hash = await hashPin(bad, salt);
      expect(await verifyPin(bad, salt, hash)).toBe(false);
    }
  });

  it('verifyPin refuse un hash d’une autre longueur ou altéré au dernier caractère', async () => {
    const salt = generatePinSalt();
    const hash = await hashPin('98765', salt);
    expect(await verifyPin('98765', salt, hash.slice(0, 63))).toBe(false);
    const flipped = `${hash.slice(0, 63)}${hash.endsWith('0') ? '1' : '0'}`;
    expect(await verifyPin('98765', salt, flipped)).toBe(false);
  });

  it('isValidFiveDigitPin ne valide que 5 chiffres (espaces tolérés)', () => {
    expect(isValidFiveDigitPin('12345')).toBe(true);
    expect(isValidFiveDigitPin(' 12345 ')).toBe(true);
    expect(isValidFiveDigitPin('01234')).toBe(true);
    expect(isValidFiveDigitPin('1234')).toBe(false);
    expect(isValidFiveDigitPin('123456')).toBe(false);
    expect(isValidFiveDigitPin('12 345')).toBe(false);
    expect(isValidFiveDigitPin('')).toBe(false);
  });
});
