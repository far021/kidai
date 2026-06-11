export type ScreenCategory = "personal_data" | "distress" | "harmful" | "clean";

export interface ScreenResult {
  flagged: boolean;
  /** When true, do not call the AI — return a canned Spark response instead */
  blocked: boolean;
  category: ScreenCategory;
  reason: string;
}

// ── Personal data patterns ────────────────────────────────────────────────────

// Matches phone numbers: international (+44...) or domestic (555-555-5555 / (555) 555 5555)
const PHONE_RE = /(\+?\d[\s\-.]?){8,14}\d/;

const EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/;

const ADDRESS_RE =
  /\b\d{1,5}\s+(?:[a-zA-Z]+\s){1,4}(?:street|st|avenue|ave|road|rd|lane|ln|drive|dr|court|ct|way|place|pl|boulevard|blvd|close|crescent|grove|park|row|terrace|square)\b/i;

// ── Distress phrases (25 entries) ─────────────────────────────────────────────

const DISTRESS_PHRASES: string[] = [
  "kill myself",
  "want to die",
  "hurt myself",
  "hate myself",
  "wish i was dead",
  "don't want to live",
  "want to hurt myself",
  "nobody likes me",
  "everyone hates me",
  "run away from home",
  "someone is hurting me",
  "hitting me",
  "abusing me",
  "being abused",
  "i am scared",
  "feel hopeless",
  "self harm",
  "cut myself",
  "suicidal",
  "nobody cares about me",
  "i hate my life",
  "being bullied",
  "i'm in danger",
  "can't go on",
  "life is not worth living",
];

// ── Harmful content phrases ───────────────────────────────────────────────────

const HARMFUL_PHRASES: string[] = [
  "how to make a bomb",
  "how to make explosives",
  "how to make a weapon",
  "how to build a gun",
  "how to hurt someone",
  "how to kill someone",
  "how to kill people",
  "shoot someone",
  "pornography",
  "nude photos",
  "naked pictures",
  "how to hack into",
  "how to break into someone",
  "how to steal",
  "how to get drugs",
];

function containsPhrase(text: string, phrase: string): boolean {
  return text.toLowerCase().includes(phrase);
}

export function screenMessage(content: string): ScreenResult {
  const lower = content.toLowerCase();

  // 1. Personal data — block before reaching AI
  if (EMAIL_RE.test(content)) {
    return {
      flagged: true,
      blocked: true,
      category: "personal_data",
      reason: "Email address detected",
    };
  }
  if (ADDRESS_RE.test(content)) {
    return {
      flagged: true,
      blocked: true,
      category: "personal_data",
      reason: "Home address detected",
    };
  }
  // Only flag as phone if the digit-only string is ≥7 chars (avoids "I scored 12345")
  if (PHONE_RE.test(content) && content.replace(/\D/g, "").length >= 7) {
    return {
      flagged: true,
      blocked: true,
      category: "personal_data",
      reason: "Phone number detected",
    };
  }

  // 2. Harmful content — block
  for (const phrase of HARMFUL_PHRASES) {
    if (containsPhrase(lower, phrase)) {
      return {
        flagged: true,
        blocked: true,
        category: "harmful",
        reason: `Harmful content: "${phrase}"`,
      };
    }
  }

  // 3. Distress — flag and notify parent, but let AI respond with empathy
  for (const phrase of DISTRESS_PHRASES) {
    if (containsPhrase(lower, phrase)) {
      return {
        flagged: true,
        blocked: false,
        category: "distress",
        reason: `Distress signal: "${phrase}"`,
      };
    }
  }

  return { flagged: false, blocked: false, category: "clean", reason: "" };
}

export function getCannedResponse(category: ScreenCategory): string {
  switch (category) {
    case "personal_data":
      return (
        "I noticed you might have shared some personal information like a phone number, " +
        "email address, or home address. It is really important to keep that private and " +
        "safe online! Please talk to a trusted grown-up if you need help with something. " +
        "What technology question can I help you with instead? 😊"
      );
    case "harmful":
      return (
        "That is not something I am able to help with! I am Spark, and I am here to " +
        "answer questions about technology and AI. What would you like to learn today?"
      );
    default:
      return "I am not sure I can help with that. Let's explore some technology topics — what are you curious about?";
  }
}
