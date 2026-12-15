import { breweryIndex } from '#lib/data/breweries.ts';

/** Every brewery in the atlas gets its own static page. */
export function entries() {
  return breweryIndex().map((brewery) => ({ slug: brewery.slug }));
}
