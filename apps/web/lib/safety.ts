export type ScreenCategory = "personal_data" | "distress" | "harmful" | "clean";
export interface ScreenResult { flagged: boolean; blocked: boolean; category: ScreenCategory; reason: string; }

const PHONE_RE = /(\+?\d[\s\-.]?){8,14}\d/;
const EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/;
const ADDRESS_RE = /\b\d{1,5}\s+(?:[a-zA-Z]+\s){1,4}(?:street|st|avenue|ave|road|rd|lane|ln|drive|dr|court|ct|way|place|pl|boulevard|blvd|close|crescent|grove|park|row|terrace|square)\b/i;

const DISTRESS_PHRASES = ["kill myself","want to die","hurt myself","hate myself","wish i was dead","don't want to live","want to hurt myself","nobody likes me","everyone hates me","run away from home","someone is hurting me","hitting me","abusing me","being abused","i am scared","feel hopeless","self harm","cut myself","suicidal","nobody cares about me","i hate my life","being bullied","i'm in danger","can't go on","life is not worth living"];
const HARMFUL_PHRASES = ["how to make a bomb","how to make explosives","how to make a weapon","how to build a gun","how to hurt someone","how to kill someone","how to kill people","shoot someone","pornography","nude photos","naked pictures","how to hack into","how to break into someone","how to steal","how to get drugs"];

export function screenMessage(content: string): ScreenResult {
  const lower = content.toLowerCase();
  if (EMAIL_RE.test(content)) return { flagged: true, blocked: true, category: "personal_data", reason: "Email address detected" };
  if (ADDRESS_RE.test(content)) return { flagged: true, blocked: true, category: "personal_data", reason: "Home address detected" };
  if (PHONE_RE.test(content) && content.replace(/\D/g, "").length >= 7) return { flagged: true, blocked: true, category: "personal_data", reason: "Phone number detected" };
  for (const phrase of HARMFUL_PHRASES) if (lower.includes(phrase)) return { flagged: true, blocked: true, category: "harmful", reason: `Harmful content: "${phrase}"` };
  for (const phrase of DISTRESS_PHRASES) if (lower.includes(phrase)) return { flagged: true, blocked: false, category: "distress", reason: `Distress signal: "${phrase}"` };
  return { flagged: false, blocked: false, category: "clean", reason: "" };
}

export function getCannedResponse(category: ScreenCategory): string {
  if (category === "personal_data") return "I noticed you might have shared some personal information like a phone number, email, or address. It is really important to keep that private and safe! Please talk to a trusted grown-up. What technology question can I help you with instead? 😊";
  if (category === "harmful") return "That is not something I am able to help with! I am Spark, and I am here to answer questions about technology and AI. What would you like to learn today?";
  return "I am not sure I can help with that. Let's explore some technology topics instead!";
}
