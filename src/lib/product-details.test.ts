import { describe, expect, it } from 'vitest';
import { productDetails } from './product-details';

describe('storefront jewellery details', () => {
  const ring = {
    name: 'Amethyst Ring', mainStoneType: 'Amethyst', silverWeight: 4.86, grossWeight: 6.8,
    diamondWeight: 0.4, csWeight: 9.3, diamondColorClarity: 'G/VS1',
  };

  it('keeps metal, total, diamond and coloured stone weights separate', () => {
    const { description, specs } = productDetails(ring);
    expect(description).toContain('6.8 g in total, including 4.86 g of silver');
    expect(description).not.toMatch(/0\.4|9\.3|G\/VS1|catalogue|barcode/);
    expect(Object.fromEntries(specs.map(s => [s.label, s.value]))).toEqual({
      'Main Stone': 'Amethyst', 'Silver Weight': '4.86 g', 'Gross Weight': '6.8 g',
      'Diamond Weight': '0.4 ct', 'Coloured Stone Weight': '9.3 ct', 'Diamond Colour & Clarity': 'G/VS1',
    });
  });

  it('does not describe the silver weight as the weight of the piece', () => {
    const { description } = productDetails({ ...ring, grossWeight: undefined });
    expect(description).toContain('silver weighs 4.86 g');
    expect(description).not.toContain('total');
  });

  it('omits missing or unusable values and deduplicates stones', () => {
    const details = productDetails({ name: 'Pendant', mainStoneType: 'None', secondaryStoneType: 'N/A',
      silverWeight: 0, grossWeight: NaN, diamondWeight: -1, csWeight: 750 });
    expect(details.specs).toEqual([]);
    expect(details.description).not.toMatch(/None|NaN|N\/A|set with|weighs/);
    expect(productDetails({ ...ring, secondaryStoneType: 'amethyst' }).description).not.toContain('and amethyst');
  });

  it('keeps the merchant description when available', () => {
    expect(productDetails({ ...ring, description: 'An oval cut.' }).description).toBe('An oval cut.');
  });
});
