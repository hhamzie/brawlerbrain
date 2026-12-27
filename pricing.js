// Quantities in the bag, saved links and inventory always count individual bottles.
export const bottlePriceCents = 3899;
export const packPriceCents = 9999;
export const packSize = 3;

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function formatPrice(cents) {
  return dollars.format(cents / 100);
}

export function priceFor(bottles) {
  const packs = Math.floor(bottles / packSize);
  const singles = bottles % packSize;
  const totalCents = packs * packPriceCents + singles * bottlePriceCents;
  return { packs, singles, totalCents, savingsCents: bottles * bottlePriceCents - totalCents };
}
