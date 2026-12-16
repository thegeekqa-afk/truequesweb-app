import { useEffect, useRef, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/lib/authContext";
import { cn } from "@/lib/utils";
import { MatchItemsBanner } from "@/components/MatchItems";
import { markNotificationsReadByLink } from "@/components/NotificationBell";
import type { ChatMessage, MatchDetail } from "@/types";

export function MatchChat() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [match, setMatch] = useState<MatchDetail | null>(null);

  useEffect(() => {
    if (!id) return;
    api.get<MatchDetail>(`/matches/${id}`).then(setMatch).catch(() => setMatch(null));
  }, [id]);
  const bottomRef = useRef<HTMLDivElement>(null);

  function refresh() {
    if (!id) return;
    api.get<ChatMessage[]>(`/matches/${id}/messages`).then(setMessages);
  }

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    // Los mensajes de este chat ya se están viendo: sus avisos quedan leídos.
    if (id) markNotificationsReadByLink(`/matches/${id}`);
  }, [id, messages.length]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || !id) return;
    const content = text;
    setText("");
    await api.post(`/matches/${id}/messages`, { content }).catch(() => {});
    refresh();
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto flex h-[80vh] max-w-xl flex-col px-4 py-10"
    >
      <h1 className="mb-3 text-xl font-semibold text-white">
        {match ? `Chat con ${match.otherUser.name}` : "Chat"}
      </h1>
      {match && (match.myListing || match.theirListing || match.tradedAt) && <MatchItemsBanner match={match} />}
      <div className="flex-1 space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-ink-800/60 p-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn("max-w-[75%] rounded-2xl px-3 py-2 text-sm", m.senderId === user?.id
              ? "ml-auto bg-brand-400 text-ink-950"
              : "bg-white/[0.06] text-neutral-100")}
          >
            {m.content}
          </div>
        ))}
        {messages.length === 0 && (
          <p className="text-center text-sm text-neutral-500">Di hola para empezar la conversación.</p>
        )}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <Input placeholder="Escribe un mensaje..." value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" disabled={!text.trim()} aria-label="Enviar mensaje">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </motion.div>
  );
}
