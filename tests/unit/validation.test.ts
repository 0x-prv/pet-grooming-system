import { describe, expect, it } from "vitest";
import { normalizePhone, parsePrice, sizeFromWeight } from "@/lib/validation";

describe("normalizePhone", () => {
  it("ginagawang 09XXXXXXXXX ang iba't ibang format ng mobile", () => {
    expect(normalizePhone("0917 111 2222")).toBe("09171112222");
    expect(normalizePhone("+63 917-111-2222")).toBe("09171112222");
    expect(normalizePhone("639171112222")).toBe("09171112222");
    expect(normalizePhone("9171112222")).toBe("09171112222");
  });
  it("tinatanggap ang landline", () => {
    expect(normalizePhone("(02) 8123-4567")).toBe("0281234567");
  });
  it("tinatanggihan ang mali", () => {
    expect(normalizePhone("123")).toBeNull();
    expect(normalizePhone("0917111222")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });
});

describe("sizeFromWeight", () => {
  it("tamang size sa hangganan ng timbang", () => {
    expect(sizeFromWeight(3)).toBe("S");
    expect(sizeFromWeight(10)).toBe("S");
    expect(sizeFromWeight(10.5)).toBe("M");
    expect(sizeFromWeight(20)).toBe("M");
    expect(sizeFromWeight(35)).toBe("L");
    expect(sizeFromWeight(40)).toBe("XL");
  });
});

describe("parsePrice", () => {
  it("binabasa ang presyo na may ₱ at comma", () => {
    expect(parsePrice("₱1,250")).toBe(1250);
    expect(parsePrice(" 300 ")).toBe(300);
  });
  it("may mensahe kapag mali", () => {
    expect(parsePrice("")).toBe("Ilagay ang presyo");
    expect(parsePrice("12.50")).toBe("Buong numero lang (walang sentimo)");
    expect(parsePrice("abc")).toBe("Buong numero lang (walang sentimo)");
    expect(parsePrice("999999")).toBe("Masyadong mataas");
  });
});
