export type Operator = "+" | "-" | "*";
export function calculateWater(
  coffee: number,
  ratio: number,
  operator: Operator,
) {
  switch (operator) {
    case "+":
      return coffee + ratio;
    case "-":
      return coffee - ratio;
    case "*":
      return coffee * ratio;
  }
}
export function eatShu(shu: number): number {
  return shu > 0 ? shu - 1 : 0;
}

export function isSaucerEmpty(shu: number): boolean {
  return shu === 0;
}

export function both(hasCoffee: boolean, bookOpen: boolean): boolean {
  return hasCoffee && bookOpen;
}
export function either(hasCoffee: boolean, bookOpen: boolean): boolean {
  return hasCoffee || bookOpen;
}
export function bookClosed(bookOpen: boolean): boolean {
  return !bookOpen;
}

export function lamps(op: "&&" | "||") {
  return [false, true].flatMap((coffee) =>
    [false, true].map((open) => ({
      coffee,
      open,
      lit: op === "&&" ? both(coffee, open) : either(coffee, open),
    })),
  );
}
