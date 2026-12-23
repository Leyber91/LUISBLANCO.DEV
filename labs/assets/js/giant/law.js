// One chain of causes for every world: starlight, then the temperature of the air, then what can condense in it. A look is
// what the chain gives. It starts with the rocky worlds under thick air; the giants still have their own rules in giant.js.
// No page and no graphics card here, so node can test it.

/** The temperature of a world that sends back `albedo` of its light. Teq: the same for a black world, as the catalogue gives it. */
export const shaded = (Teq, albedo) => Teq * (1 - albedo) ** 0.25;
/** The temperature high in still air, warmed only from below (Guillot 2010, eq. 28): the coldest a cloud can count on. */
export const skin = (Teq, albedo) => 0.84 * shaded(Teq, albedo);

/** Where sulphuric acid condenses, in K. ln p = 16.259 - 10156 / T, p in atmospheres (Ayers and others 1980, as given by Gao and others 2014, arXiv 1312.3750). bar: the pressure
    of the air; share: how much of it is acid vapour. At Venus's cloud base (1.3 bar, 5 in a million) this gives 360 K. */
export const acidDew = (bar, share = 5e-6) => 10156 / (16.259 - Math.log(bar / 1.01325 * share));

export const DECK = 0.76;                                // the share of light Venus's deck sends back
/** How much of a rocky world under thick air acid cloud can hold, 0 to 1, read at the cold top (0.01 bar, 308 K). 1 where even a
    black world is cold enough (under 366 K), 0 where it is too hot even under a deck as bright as Venus's (over 524 K). Between, a
    deck lasts only because it is bright, and is drawn broken. The broken part is a rule of ours. It would be proved wrong by an
    unbroken deck past the hot end, or clear air short of the cold one. */
export function acidCover(Teq, share = 5e-6) {
  const dew = acidDew(0.01, share), dark = skin(Teq, 0), bright = skin(Teq, DECK);
  return dark <= dew ? 1 : bright >= dew ? 0 : (dew - bright) / (dark - bright);
}
