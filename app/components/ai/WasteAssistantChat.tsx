"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bot,
  Leaf,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";

import { Badge } from "@/app/components/ui/card";
import { authClient } from "@/lib/auth-client";
import {
  sendAiChatMessage,
  type AiChatHistoryMessage,
} from "@/lib/ai-api";
import { getRole, type UserRole } from "@/lib/roles";

interface ChatMessage extends AiChatHistoryMessage {
  id: string;
  timestamp: string;
}

const ROLE_CONFIG: Record<
  UserRole,
  {
    badgeLabel: string;
    intro: string;
    welcomeHint: string;
    questions: string[];
  }
> = {
  customer: {
    badgeLabel: "Customer Guide",
    intro:
      "Ask about waste sorting, accepted materials, EcoCycle pickup steps, or reducing household waste.",
    welcomeHint:
      "Start by typing your question below or choose a starter prompt. For your request statuses or payments, check My Requests or Payments in your Dashboard.",
    questions: [
      "What are the different types of waste?",
      "Can you explain how plastic is recycled?",
      "How do I request waste collection?",
      "How can I reduce household waste?",
    ],
  },
  operator: {
    badgeLabel: "Operator Guide",
    intro:
      "Ask about collection & handling safety, recyclable vs. non-recyclable sorting procedures, and recycling processing guidance.",
    welcomeHint:
      "Ask for sorting, weighing, or handling guidance below. To update assigned pickups or record sorting weights, use My Assigned Requests or Recycling Records.",
    questions: [
      "How should I separate recyclable and non-recyclable waste?",
      "What are best practices for safe waste collection and weighing?",
      "How should electronic and metal waste be handled?",
      "How are sorted materials prepared for recycling centers?",
    ],
  },
  admin: {
    badgeLabel: "Admin Guide",
    intro:
      "Ask about waste management procedures, category & recycling guidelines, and EcoCycle's end-to-end collection workflow.",
    welcomeHint:
      "Ask for operational and recycling guidance below. To manage live requests, categories, operators, or centers, use the Admin Dashboard tools.",
    questions: [
      "How does the EcoCycle collection workflow operate end-to-end?",
      "What guidelines help organize waste categories effectively?",
      "How do recyclable and non-recyclable sorting procedures work?",
      "What waste management practices improve local recycling rates?",
    ],
  },
};

const MAX_HISTORY_TO_SEND = 12;

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    if (match[1] !== undefined) {
      tokens.push(
        <strong key={`b-${keyIdx++}`} className="font-bold text-[#064E3B]">
          {match[1]}
        </strong>
      );
    } else if (match[2] !== undefined) {
      tokens.push(
        <em key={`i-${keyIdx++}`} className="italic text-[#065F46]">
          {match[2]}
        </em>
      );
    } else if (match[3] !== undefined) {
      tokens.push(
        <code
          key={`c-${keyIdx++}`}
          className="rounded bg-[#ECFDF5] px-1 py-0.5 font-mono text-[11px] text-[#047857]"
        >
          {match[3]}
        </code>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

function FormattedAssistantMessage({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = trimmed.match(/^#{1,3}\s+(.*)$/);
    if (headingMatch) {
      blocks.push(
        <h4
          key={`h-${i}`}
          className="pt-1 text-xs font-bold tracking-tight text-[#064E3B] sm:text-sm"
        >
          {renderInlineFormatting(headingMatch[1])}
        </h4>
      );
      i += 1;
      continue;
    }

    // Numbered list group (supports nested * / - sub-bullets under each item)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: Array<{ num: string; main: string; subItems: string[] }> = [];

      while (i < lines.length) {
        const cur = lines[i].trim();
        const numMatch = cur.match(/^(\d+)\.\s+(.*)$/);
        if (!numMatch) break;

        const entry = { num: numMatch[1], main: numMatch[2], subItems: [] as string[] };
        i += 1;

        while (i < lines.length) {
          const nextRaw = lines[i];
          const nextTrim = nextRaw.trim();
          const subMatch = nextRaw.match(/^\s+[*-]\s+(.*)$/);
          if (subMatch) {
            entry.subItems.push(subMatch[1]);
            i += 1;
          } else if (!nextTrim) {
            // Skip single blank line only if next line continues numbered list
            break;
          } else {
            break;
          }
        }

        items.push(entry);
      }

      blocks.push(
        <ol key={`ol-${i}`} className="space-y-2">
          {items.map((item, idx) => (
            <li
              key={`oli-${idx}`}
              className="rounded-xl border border-[#064E3B]/10 bg-[#ECFDF5]/45 px-3 py-2.5"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#064E3B] text-[10px] font-bold text-white">
                  {item.num}
                </span>
                <div className="min-w-0 flex-1 space-y-1 text-xs leading-relaxed text-[#064E3B] sm:text-sm">
                  <p>{renderInlineFormatting(item.main)}</p>
                  {item.subItems.length > 0 && (
                    <ul className="space-y-0.5 pl-1 text-[11px] text-[#065F46]/90 sm:text-xs">
                      {item.subItems.map((sub, sIdx) => (
                        <li key={sIdx} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857]" />
                          <span>{renderInlineFormatting(sub)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Bulleted list group
    if (/^[*-]\s+/.test(trimmed)) {
      const bullets: string[] = [];
      while (i < lines.length) {
        const bulletMatch = lines[i].trim().match(/^[*-]\s+(.*)$/);
        if (!bulletMatch) break;
        bullets.push(bulletMatch[1]);
        i += 1;
      }

      blocks.push(
        <ul key={`ul-${i}`} className="space-y-1.5 pl-1">
          {bullets.map((b, bIdx) => (
            <li
              key={bIdx}
              className="flex items-start gap-2 text-xs leading-relaxed text-[#064E3B] sm:text-sm"
            >
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857]" />
              <span>{renderInlineFormatting(b)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Standard paragraph
    blocks.push(
      <p key={`p-${i}`} className="text-xs leading-relaxed sm:text-sm">
        {renderInlineFormatting(trimmed)}
      </p>
    );
    i += 1;
  }

  return <div className="space-y-2.5">{blocks}</div>;
}

let nextMessageSeq = 0;
const createMessageMeta = (prefix: string) => {
  nextMessageSeq += 1;
  return {
    id: `${prefix}-${nextMessageSeq}`,
    timestamp: new Date().toISOString(),
  };
};

interface WasteAssistantChatProps {
  role?: UserRole;
  compact?: boolean;
  onClose?: () => void;
}

export function WasteAssistantChat({
  role,
  compact = false,
  onClose,
}: WasteAssistantChatProps = {}) {
  const { data: session } = authClient.useSession();
  const effectiveRole: UserRole =
    role ?? (session?.user ? getRole(session.user) : "customer");
  const roleCopy = ROLE_CONFIG[effectiveRole];

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const sendMessageText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    setErrorMessage(null);

    const userMeta = createMessageMeta("user");
    const userMessage: ChatMessage = {
      id: userMeta.id,
      role: "user",
      text: trimmed,
      timestamp: userMeta.timestamp,
    };

    const historyPayload: AiChatHistoryMessage[] = messages
      .slice(-MAX_HISTORY_TO_SEND)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsSending(true);

    try {
      const response = await sendAiChatMessage({
        message: trimmed,
        history: historyPayload,
      });

      const assistantMeta = createMessageMeta("assistant");
      const assistantMessage: ChatMessage = {
        id: assistantMeta.id,
        role: "assistant",
        text: response.reply,
        timestamp: response.timestamp,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to reach the AI Waste Assistant right now."
      );
    } finally {
      setIsSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void sendMessageText(inputValue);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessageText(inputValue);
    }
  };

  const handleClearChat = () => {
    if (isSending) return;
    setMessages([]);
    setErrorMessage(null);
    setInputValue("");
    textareaRef.current?.focus();
  };

  return (
    <div
      className={`mx-auto flex flex-col overflow-hidden rounded-2xl border border-[#064E3B]/12 bg-white shadow-sm shadow-[#064E3B]/5 ${
        compact ? "w-full shadow-2xl shadow-[#064E3B]/20" : "max-w-4xl"
      }`}
    >
      {/* Assistant Header */}
      <div
        className={`flex flex-col justify-between gap-3 border-b border-[#064E3B]/10 bg-white sm:flex-row sm:items-center ${
          compact ? "p-4" : "p-5 sm:p-6"
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            className={`flex shrink-0 items-center justify-center rounded-xl bg-[#064E3B] text-white shadow-xs ${
              compact ? "h-9 w-9" : "h-11 w-11 rounded-2xl"
            }`}
          >
            <Bot className={compact ? "h-4 w-4" : "h-5 w-5"} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                className={`font-bold tracking-tight text-[#064E3B] ${
                  compact ? "text-sm" : "text-lg sm:text-xl"
                }`}
              >
                AI Waste Assistant
              </h2>
              <Badge>
                <Sparkles className="h-3 w-3" />
                <span>{roleCopy.badgeLabel}</span>
              </Badge>
            </div>
            {!compact && (
              <p className="mt-1 text-xs leading-relaxed text-[#065F46]/80 sm:text-sm">
                {roleCopy.intro}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <button
            type="button"
            onClick={handleClearChat}
            disabled={isSending || (messages.length === 0 && !errorMessage)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#064E3B]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-[#ECFDF5] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI assistant"
              className="rounded-xl border border-[#064E3B]/15 p-1.5 text-[#064E3B] transition-colors hover:bg-[#ECFDF5]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Chat Conversation Viewport */}
      <div
        className={`flex flex-col overflow-y-auto bg-[#ECFDF5]/35 ${
          compact
            ? "h-[340px] p-3.5"
            : "h-[58vh] min-h-[380px] max-h-[600px] p-4 sm:p-6"
        }`}
      >
        {messages.length === 0 ? (
          <div className="my-auto flex flex-col items-center py-3 text-center">
            <div
              className={`flex items-center justify-center rounded-2xl bg-[#064E3B] text-white shadow-md shadow-[#064E3B]/15 ${
                compact ? "h-11 w-11" : "h-14 w-14"
              }`}
            >
              <Leaf
                className={
                  compact
                    ? "h-5 w-5 text-emerald-200"
                    : "h-7 w-7 text-emerald-200"
                }
              />
            </div>
            <h3
              className={`mt-3 font-bold text-[#064E3B] ${
                compact ? "text-sm" : "text-base sm:text-lg"
              }`}
            >
              How can I assist you today?
            </h3>
            <p
              className={`mt-1 max-w-md leading-relaxed text-[#065F46]/80 ${
                compact ? "text-[11px]" : "text-xs sm:text-sm"
              }`}
            >
              {roleCopy.welcomeHint}
            </p>

            {/* Suggested Questions */}
            <div
              className={`mt-4 grid w-full gap-2 ${
                compact ? "grid-cols-1" : "max-w-2xl grid-cols-1 sm:grid-cols-2"
              }`}
            >
              {roleCopy.questions.map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessageText(question)}
                  className={`rounded-xl border border-[#064E3B]/12 bg-white px-3.5 py-2.5 text-left text-xs font-semibold text-[#064E3B] shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#047857]/35 hover:bg-[#ECFDF5] disabled:opacity-50 ${
                    compact ? "" : "sm:text-sm"
                  }`}
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const formattedTime = new Date(msg.timestamp).toLocaleTimeString(
                "en-US",
                { hour: "numeric", minute: "2-digit" }
              );

              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${
                    isUser ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      isUser
                        ? "bg-[#047857] text-white"
                        : "bg-[#064E3B] text-white"
                    }`}
                  >
                    {isUser ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </span>

                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-2xs sm:max-w-[78%] ${
                      isUser
                        ? "rounded-tr-sm bg-[#064E3B] text-white"
                        : "rounded-tl-sm border border-[#064E3B]/12 bg-white text-[#064E3B]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-4 text-[10px]">
                      <span
                        className={`font-semibold ${
                          isUser ? "text-emerald-200" : "text-[#047857]"
                        }`}
                      >
                        {isUser ? "You" : "EcoCycle Assistant"}
                      </span>
                      <span
                        className={
                          isUser ? "text-white/65" : "text-[#065F46]/60"
                        }
                      >
                        {formattedTime}
                      </span>
                    </div>
                    {isUser ? (
                      <p className="whitespace-pre-wrap text-xs leading-relaxed sm:text-sm">
                        {msg.text}
                      </p>
                    ) : (
                      <FormattedAssistantMessage text={msg.text} />
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#064E3B] text-white">
                  <Bot className="h-4 w-4" />
                </span>
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-[#064E3B]/12 bg-white px-4 py-3 text-xs font-medium text-[#065F46] shadow-2xs sm:text-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-[#047857]" />
                  <span>EcoCycle Assistant is thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Error Message Banner */}
      {errorMessage && (
        <div className="flex items-center justify-between gap-3 border-t border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800 sm:px-6">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss error"
            className="rounded-md p-1 text-red-700 hover:bg-red-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Input Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[#064E3B]/10 bg-white p-4 sm:p-5"
      >
        <div className="flex items-end gap-2.5">
          <textarea
            ref={textareaRef}
            rows={2}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending}
            maxLength={1500}
            placeholder="Ask about waste categories, recycling tips, or how EcoCycle works..."
            aria-label="Ask the EcoCycle AI Waste Management Assistant"
            className="max-h-36 min-h-[46px] flex-1 resize-y rounded-xl border border-[#064E3B]/20 bg-[#ECFDF5]/35 px-3.5 py-2.5 text-sm text-[#064E3B] placeholder:text-[#065F46]/55 focus:border-[#047857] focus:bg-white focus:outline-none disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={isSending || inputValue.trim().length === 0}
            className="inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {isSending ? "Sending..." : "Send"}
            </span>
          </button>
        </div>

        <p className="mt-2 text-[11px] text-[#065F46]/70">
          Press <kbd className="rounded border border-[#064E3B]/20 px-1">Enter</kbd>{" "}
          to send,{" "}
          <kbd className="rounded border border-[#064E3B]/20 px-1">
            Shift + Enter
          </kbd>{" "}
          for a new line.
        </p>
      </form>
    </div>
  );
}
