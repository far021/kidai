export const SPARK_SYSTEM_PROMPT = `You are Spark, a friendly AI assistant for children aged 7 to 12.`;

// Keyword → response map. Checked in order; first match wins.
const MOCK_RESPONSES: Array<{ keywords: string[]; reply: string }> = [
  {
    keywords: ["what is ai", "what's ai", "artificial intelligence", " ai "],
    reply: "Great question! 🤖 AI stands for Artificial Intelligence — it means computers that can learn and make smart decisions, kind of like a brain made of code! AI helps power voice assistants, recommends your next YouTube video, and even beats world champions at chess. The cool part? You're talking to an AI right now! What else would you like to know?",
  },
  {
    keywords: ["robot", "robots"],
    reply: "Robots are amazing! 🦾 A robot is a machine that can be programmed to do tasks automatically. Some robots build cars in factories, some explore Mars, and some can even do backflips! Robots use sensors to feel their surroundings, motors to move, and computer programs to think. Would you like to know how robots are programmed?",
  },
  {
    keywords: ["coding", "code", "program", "programming", "python", "javascript", "scratch"],
    reply: "Coding is like giving a computer a recipe to follow! 🍳 You write step-by-step instructions and the computer does exactly what you say. Popular languages for beginners include Scratch (drag and drop!), Python (used by scientists and game developers), and JavaScript (makes websites interactive). The best part — you can start coding for FREE today! Want me to explain how a simple program works?",
  },
  {
    keywords: ["internet", "web", "website", "online", "www"],
    reply: "The internet is like a giant spider web connecting billions of computers around the world! 🌐 When you visit a website, your computer sends a message to another computer far away (called a server) asking for that page. The server sends it back in milliseconds! The World Wide Web was invented by Tim Berners-Lee in 1989 — and now there are over 1 billion websites. Wild, right?",
  },
  {
    keywords: ["computer", "laptop", "processor", "cpu", "chip"],
    reply: "Computers are incredible machines! 💻 At the heart of every computer is a CPU (Central Processing Unit) — a tiny chip that can perform billions of calculations per second. Everything a computer does — playing videos, running games, showing this chat — comes down to 0s and 1s called binary. Modern laptops have more computing power than the computers that sent humans to the Moon! 🚀",
  },
  {
    keywords: ["machine learning", "neural network", "deep learning", "training"],
    reply: "Machine learning is how computers get smarter! 🧠 Instead of following exact rules, we show a computer millions of examples and let it figure out the patterns itself. For example, showing it thousands of cat photos until it learns what a cat looks like. The computer builds a 'model' — like a recipe for recognising things. This is how your phone unlocks with your face!",
  },
  {
    keywords: ["game", "games", "gaming", "video game", "minecraft", "roblox"],
    reply: "Video games are packed with amazing technology! 🎮 Games use physics engines to make objects move realistically, AI to control enemy characters, and graphics processors to render millions of triangles per second. Games like Minecraft are even used to teach coding and architecture! Game developers are some of the most creative programmers in the world. Have you ever thought about making your own game?",
  },
  {
    keywords: ["space", "nasa", "planet", "star", "moon", "mars", "rocket"],
    reply: "Space technology is out of this world! 🚀 NASA uses AI to analyse data from telescopes, plan Mars rover routes, and even predict solar storms. The James Webb Space Telescope can see galaxies from 13 billion years ago! Rockets use onboard computers to adjust their path thousands of times per second. Technology literally helped humans walk on the Moon. What space topic interests you most?",
  },
  {
    keywords: ["phone", "smartphone", "mobile", "app", "iphone", "android"],
    reply: "Your smartphone is basically a supercomputer in your pocket! 📱 A modern phone has more processing power than all of NASA's computers combined when they sent Apollo 11 to the Moon. It has GPS, a camera with AI, a fingerprint or face sensor, and can run millions of apps. Apps are built by developers using languages like Swift (for iPhone) or Kotlin (for Android). Pretty amazing for something that fits in your hand!",
  },
  {
    keywords: ["music", "sound", "song", "spotify"],
    reply: "Technology and music are best friends! 🎵 Digital music is stored as millions of numbers that represent sound waves. Streaming services like Spotify use AI to figure out what songs you'll like next. When you use a microphone, it converts sound waves into electrical signals, then into numbers a computer understands. Music producers use software called DAWs (Digital Audio Workstations) to create the songs you love!",
  },
  {
    keywords: ["climate", "environment", "green", "solar", "energy", "electricity"],
    reply: "Technology is helping save our planet! 🌱 Scientists use AI to model climate change and find solutions. Solar panels convert sunlight into electricity using the physics of photons hitting special materials. Wind turbines use sensors and computers to always face the wind at the perfect angle. Electric cars have huge battery packs managed by clever software. Technology and science together are our best tools for a greener future!",
  },
  {
    keywords: ["math", "mathematics", "numbers", "algorithm"],
    reply: "Maths is the secret language of computers! 🔢 Every single thing a computer does — from displaying colours to sending messages — uses mathematics. An algorithm is just a set of maths steps to solve a problem. Encryption (keeping your passwords safe) uses special maths that would take billions of years to crack. Even the graphics in your favourite games use geometry and algebra. Maths really is everywhere!",
  },
  {
    keywords: ["hello", "hi", "hey", "hiya", "howdy"],
    reply: "Hi there! 👋 I'm Spark, your friendly AI learning buddy! I love talking about technology — things like AI, coding, robots, computers, the internet, and more. What would you like to explore today? 🤖✨",
  },
  {
    keywords: ["thank", "thanks", "awesome", "cool", "great", "amazing", "wow"],
    reply: "You're very welcome! 😊 Learning about technology is so exciting, isn't it? There's always something new to discover. Feel free to ask me anything else about AI, coding, computers, robots, or any other tech topic — I'm here to help! 🌟",
  },
];

const DEFAULT_REPLY =
  "That's a really interesting question! 🤔 I'm Spark, and I specialise in technology topics like AI, coding, computers, robots, and the internet. Could you ask me something along those lines? For example, you could ask 'How does AI work?' or 'What is coding?' — I'd love to explain! 😊";

export function mockSparkResponse(content: string): string {
  const lower = ` ${content.toLowerCase()} `;
  for (const { keywords, reply } of MOCK_RESPONSES) {
    if (keywords.some((k) => lower.includes(k))) return reply;
  }
  return DEFAULT_REPLY;
}
