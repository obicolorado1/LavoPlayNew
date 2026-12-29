import { describe, expect, it } from 'vitest';
import { buildCsvContent } from './csvExport';

describe('buildCsvContent — export CSV (Excel FR)', () => {
  it('préfixe le BOM UTF-8 et joint les lignes en CRLF avec séparateur ;', () => {
    expect(buildCsvContent(['Nom', 'Montant'], [['Awa', 2500]])).toBe(
      '\uFEFFNom;Montant\r\nAwa;2500',
    );
    expect(buildCsvContent(['Nom'], [])).toBe('\uFEFFNom');
  });

  it('quote les cellules contenant ; , " ou un saut de ligne, guillemets doublés', () => {
    const out = buildCsvContent(['h'], [['a;b', 'a,b', 'a"b', 'a\nb', 'a\rb']]);
    expect(out).toBe('\uFEFFh\r\n"a;b";"a,b";"a""b";"a\nb";"a\rb"');
  });

  it('échappe aussi les en-têtes', () => {
    expect(buildCsvContent(['Montant;HT', 'Dit "oui"'], [['1', '2']])).toBe(
      '\uFEFF"Montant;HT";"Dit ""oui"""\r\n1;2',
    );
  });

  it('null/undefined deviennent vides, booléens et nombres sont stringifiés', () => {
    expect(buildCsvContent(['a', 'b', 'c', 'd', 'e'], [[null, undefined, true, false, 0]])).toBe(
      '\uFEFFa;b;c;d;e\r\n;;true;false;0',
    );
  });

  it('les accents passent tels quels (protégés par le BOM)', () => {
    expect(buildCsvContent(['Client', 'Véhicule'], [['Kouamé', 'Citroën C3']])).toBe(
      '\uFEFFClient;Véhicule\r\nKouamé;Citroën C3',
    );
  });
});
