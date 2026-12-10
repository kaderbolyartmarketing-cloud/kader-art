-- Document print pricing stored in products.metadata alongside printOptions.
-- Shape: metadata.printPrices.{canvas|paper}.{fullFrame|scrollFrame|noFrame}[sizeLabel] = integer cents (non-negative).
-- noFrame prices are derived on save from fullFrame / scrollFrame when a size appears in either list.
COMMENT ON COLUMN public.products.metadata IS
  'JSON metadata: printOptions (canvas/paper × frame → size label arrays), printPrices (canvas/paper × frame → { sizeLabel: amount_cents integer }), plus other keys.';
