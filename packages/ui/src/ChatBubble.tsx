interface ChatBubbleProps {
  sender: "child" | "spark";
  content: string;
  timestamp: Date;
  flagged?: boolean;
  flagReason?: string;
}

export function ChatBubble({ sender, content, timestamp, flagged, flagReason }: ChatBubbleProps) {
  const isChild = sender === "child";

  return (
    <div className={`flex ${isChild ? "justify-end" : "justify-start"} mb-4`}>
      <div className={`max-w-[80%] ${isChild ? "order-2" : "order-1"}`}>
        <div
          className={`rounded-3xl px-5 py-3 text-lg leading-relaxed ${
            isChild
              ? "rounded-br-md bg-violet-600 text-white"
              : "rounded-bl-md bg-white text-gray-800 shadow-sm"
          }`}
        >
          {content}
        </div>
        <div
          className={`mt-1 flex items-center gap-2 text-xs text-gray-400 ${
            isChild ? "justify-end" : "justify-start"
          }`}
        >
          <span>
            {timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
          {flagged && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
              ⚑ {flagReason ?? "Flagged"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
