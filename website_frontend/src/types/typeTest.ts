// Helpers for the *.type-test.ts files, checked by `npm run type-check`. Types only, so nothing ships.
export type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
export type Expect<T extends true> = T;
