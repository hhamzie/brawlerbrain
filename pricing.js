// Quantities in the bag, saved links and inventory always count individual bottles.
export const bottlePrice = 50;
export const packPrice = 120;
export const packSize = 3;

export function priceFor(bottles) {
  const packs = Math.floor(bottles / packSize);
  const singles = bottles % packSize;
  const total = packs * packPrice + singles * bottlePrice;
  return { packs, singles, total, savings: bottles * bottlePrice - total };
}
