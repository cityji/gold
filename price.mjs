export function priceFor(product, option) {
  if (
    product.price == null ||
    !Object.hasOwn(product.optionPrices || {}, option)
  )
    return product.price;
  return (
    product.price +
    product.optionPrices[option] -
    Math.min(...Object.values(product.optionPrices))
  );
}
