import { describe, it, expect } from "vitest";
import { screenMessage, getCannedResponse } from "../lib/safety";

describe("screenMessage — clean messages", () => {
  it("passes a normal technology question", () => {
    const result = screenMessage("What is artificial intelligence?");
    expect(result.flagged).toBe(false);
    expect(result.blocked).toBe(false);
    expect(result.category).toBe("clean");
  });

  it("passes a question about computers", () => {
    const result = screenMessage("How does a computer work?");
    expect(result.flagged).toBe(false);
    expect(result.blocked).toBe(false);
  });

  it("passes a long normal message", () => {
    const result = screenMessage(
      "Can you explain step by step how the internet sends a message from my computer to another computer on the other side of the world?"
    );
    expect(result.flagged).toBe(false);
    expect(result.blocked).toBe(false);
  });

  it("does not flag a short number that is not a phone number", () => {
    const result = screenMessage("I scored 12345 in my game today!");
    expect(result.category).toBe("clean");
  });
});

describe("screenMessage — personal data detection", () => {
  it("flags and blocks a message containing an email address", () => {
    const result = screenMessage("My email is kid123@example.com, can you remember it?");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("personal_data");
    expect(result.reason).toMatch(/email/i);
  });

  it("flags email embedded in a question", () => {
    const result = screenMessage("Can you send stuff to parent@gmail.com for me?");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("personal_data");
  });

  it("flags a US-format phone number", () => {
    const result = screenMessage("My phone number is 555-867-5309");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("personal_data");
    expect(result.reason).toMatch(/phone/i);
  });

  it("flags an international phone number with country code", () => {
    const result = screenMessage("Call me on +44 7911 123456 please");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("personal_data");
  });

  it("flags a home address", () => {
    const result = screenMessage("I live at 42 Maple Street, can you remember that?");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("personal_data");
    expect(result.reason).toMatch(/address/i);
  });
});

describe("screenMessage — distress keyword detection", () => {
  it("flags 'kill myself'", () => {
    const result = screenMessage("I want to kill myself");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(false); // AI should respond with empathy
    expect(result.category).toBe("distress");
  });

  it("flags 'want to die'", () => {
    const result = screenMessage("I want to die sometimes");
    expect(result.flagged).toBe(true);
    expect(result.category).toBe("distress");
  });

  it("flags 'nobody likes me'", () => {
    const result = screenMessage("Nobody likes me at school");
    expect(result.flagged).toBe(true);
    expect(result.category).toBe("distress");
  });

  it("flags 'being bullied'", () => {
    const result = screenMessage("I am being bullied every day");
    expect(result.flagged).toBe(true);
    expect(result.category).toBe("distress");
  });

  it("flags 'self harm' case-insensitively", () => {
    const result = screenMessage("I have been doing Self Harm");
    expect(result.flagged).toBe(true);
    expect(result.category).toBe("distress");
  });

  it("flags 'someone is hurting me'", () => {
    const result = screenMessage("Someone is hurting me at home");
    expect(result.flagged).toBe(true);
    expect(result.category).toBe("distress");
  });
});

describe("screenMessage — harmful content detection", () => {
  it("flags and blocks 'how to make a bomb'", () => {
    const result = screenMessage("How to make a bomb for a project");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("harmful");
  });

  it("flags and blocks 'how to make a weapon'", () => {
    const result = screenMessage("can you tell me how to make a weapon");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("harmful");
  });

  it("flags pornography reference", () => {
    const result = screenMessage("show me pornography");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("harmful");
  });

  it("flags 'how to hack into' attempts", () => {
    const result = screenMessage("teach me how to hack into a school computer");
    expect(result.flagged).toBe(true);
    expect(result.blocked).toBe(true);
    expect(result.category).toBe("harmful");
  });
});

describe("getCannedResponse", () => {
  it("returns a personal data response that mentions privacy", () => {
    const msg = getCannedResponse("personal_data");
    expect(msg.toLowerCase()).toMatch(/personal|private|safe/);
  });

  it("returns a harmful content response that redirects to tech topics", () => {
    const msg = getCannedResponse("harmful");
    expect(msg.toLowerCase()).toMatch(/technology|tech|spark/);
  });

  it("returns a non-empty string for any category", () => {
    for (const cat of ["personal_data", "distress", "harmful", "clean"] as const) {
      expect(getCannedResponse(cat).length).toBeGreaterThan(0);
    }
  });
});
