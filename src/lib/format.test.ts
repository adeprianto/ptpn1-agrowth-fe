import { describe, expect, it } from "vitest";
import { amountDigits } from "./format";

describe("amountDigits", () => {
  it.each([
    ["1.500.000,00", "1500000"],
    ["1,500,000", "1500000"], // format Inggris: koma = ribuan
    ["1,500,000.00", "1500000"],
    ["1.500.000", "1500000"],
    ["Rp 1.500.000,-", "1500000"],
    ["Rp 7.500.000", "7500000"],
    ["1.500.000,5 ", "1500000"],
    ["15.000,", "15000"], // koma baru diketik
    ["1.50", "150"], // menghapus angka terakhir di "1.500" pada CurrencyInput
    ["1.5000", "15000"], // mengetik angka setelah "1.500"
    ["", ""],
  ])("%j -> %j", (input, expected) => {
    expect(amountDigits(input)).toBe(expected);
  });
});
