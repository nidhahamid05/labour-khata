import { expect, test } from "vitest"
import { optionalPhone } from "./validation"

test.each([
  ["", null],
  ["98765 43210", "+919876543210"],
  ["+91 98765-43210", "+919876543210"],
  ["+14155550123", "+14155550123"],
])("phone %j -> %j", (input, expected) => {
  expect(optionalPhone.parse(input)).toBe(expected)
})

test.each(["12345", "0987654321", "+0123456789", "phone"])("rejects %j", (input) => {
  expect(optionalPhone.safeParse(input).success).toBe(false)
})
