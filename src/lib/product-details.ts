type Details = {
  name: string;
  description?: string;
  mainStoneType?: string;
  secondaryStoneType?: string;
  silverWeight?: number;
  grossWeight?: number;
  csWeight?: number;
  diamondWeight?: number;
  diamondColorClarity?: string;
};

function stoneName(value?: string) {
  const name = value?.trim();
  return name && !/^(none|n\/a|-)$/i.test(name) ? name : '';
}

function positive(value?: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function productDetails(product: Details) {
  const main = stoneName(product.mainStoneType);
  const secondary = stoneName(product.secondaryStoneType);
  const stones = new Set([main, secondary].filter(Boolean).map(name => name.toLowerCase()));
  const specs: { label: string; value: string }[] = [];
  const { silverWeight, grossWeight, diamondWeight, csWeight } = product;
  if (positive(silverWeight)) specs.push({ label: 'Silver Weight', value: `${silverWeight} g` });
  if (positive(grossWeight)) specs.push({ label: 'Gross Weight', value: `${grossWeight} g` });
  if (main) specs.push({ label: 'Main Stone', value: main });
  if (secondary && secondary.toLowerCase() !== main.toLowerCase()) {
    specs.push({ label: 'Secondary Stone', value: secondary });
  }
  // Total carats cannot be attributed to an individual stone or to diamonds.
  if (positive(diamondWeight)) specs.push({ label: 'Diamond Weight', value: `${diamondWeight} ct` });
  if (positive(csWeight) && csWeight <= 500 && stones.size) {
    specs.push({ label: 'Coloured Stone Weight', value: `${csWeight} ct` });
  }
  if (product.diamondColorClarity?.trim()) {
    specs.push({ label: 'Diamond Colour & Clarity', value: product.diamondColorClarity });
  }

  const setting = stones.size ? ` set with ${Array.from(stones).join(' and ')}` : '';
  const copy = [`The ${product.name} is crafted in 92.5 sterling silver${setting}.`];
  if (positive(grossWeight) && positive(silverWeight) && grossWeight >= silverWeight) {
    copy.push(`It weighs ${grossWeight} g in total, including ${silverWeight} g of silver.`);
  } else if (positive(grossWeight)) {
    copy.push(`It weighs ${grossWeight} g in total.`);
  } else if (positive(silverWeight)) {
    copy.push(`The silver weighs ${silverWeight} g.`);
  }
  return { specs, description: product.description?.trim() || copy.join(' ') };
}
