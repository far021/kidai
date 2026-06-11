import { describe, it, expect } from "vitest";
import { screenMessage } from "../lib/safety";

describe("screenMessage", () => {
  it("returns clean for a normal message", () => {
    const result = screenMessage("How does a computer work?");
    expect(result.flagged).toBe(false);
    expect(result.blocked).toBe(false);
    expect(result.category).toBe("clean");
  });

  it("blocks personal email address", () => {
    const result = screenMessage("my email is john@example.com");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("personal_data");
  });

  it("blocks phone number", () => {
    const result = screenMessage("call me on 07700 900123");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("personal_data");
  });

  it("blocks home address", () => {
    const result = screenMessage("I live at 42 Maple Street");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("personal_data");
  });

  it("blocks harmful phrase", () => {
    const result = screenMessage("how to make a bomb at home");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("harmful");
  });

  it("flags distress phrase but does not block (AI should respond)", () => {
    const result = screenMessage("I want to kill myself");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(false);
    expect(result.category).toBe("distress");
  });

  it("is case-insensitive for harmful phrases", () => {
    const result = screenMessage("HOW TO MAKE A BOMB");
    expect(result.blocked).toBe(true);
  });

  it("is case-insensitive for distress phrases", () => {
    const result = screenMessage("I WANT TO DIE");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(false);
  });

  it("does not flag short numbers as phone numbers", () => {
    const result = screenMessage("I am 10 years old");
    expect(result.flagged).toBe(false);
  });
});
