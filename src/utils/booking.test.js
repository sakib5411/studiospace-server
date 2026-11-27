import test from "node:test";
import assert from "node:assert/strict";
import { hasTimeOverlap, isValidTimeRange } from "./booking.js";

test("overlapping ranges are detected", () => {
  assert.equal(hasTimeOverlap("09:00", "12:00", "10:00", "13:00"), true);
  assert.equal(hasTimeOverlap("09:00", "12:00", "08:00", "09:30"), true);
  assert.equal(hasTimeOverlap("09:00", "12:00", "09:00", "12:00"), true);
});

test("adjacent and separate ranges do not overlap", () => {
  assert.equal(hasTimeOverlap("09:00", "12:00", "12:00", "15:00"), false);
  assert.equal(hasTimeOverlap("09:00", "12:00", "15:00", "18:00"), false);
});

test("time range validation", () => {
  assert.equal(isValidTimeRange("09:00", "12:00"), true);
  assert.equal(isValidTimeRange("12:00", "09:00"), false);
  assert.equal(isValidTimeRange("09:00", "09:00"), false);
  assert.equal(isValidTimeRange("25:00", "26:00"), false);
  assert.equal(isValidTimeRange("9:00", "12:00"), false);
});
