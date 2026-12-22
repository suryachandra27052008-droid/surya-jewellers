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

  const plural = /\b(earrings|studs)$/i.test(product.name);
  const metal = plural ? `These ${product.name.toLowerCase()} are crafted` : `The ${product.name} is crafted`;
  const setting = stones.size ? ` and set with ${Array.from(stones).join(' and ')}` : '';
  const copy = [`${metal} in 925 sterling silver${setting}.`];
  const subject = plural ? 'They weigh' : 'It weighs';
  if (positive(grossWeight) && positive(silverWeight) && grossWeight >= silverWeight) {
    copy.push(`${subject} ${grossWeight} g in total, including ${silverWeight} g of silver.`);
  } else if (positive(grossWeight)) {
    copy.push(`${subject} ${grossWeight} g in total.`);
  } else if (positive(silverWeight)) {
    copy.push(`The silver weighs ${silverWeight} g.`);
  }
  return { specs, description: product.description?.trim() || copy.join(' ') };
}
