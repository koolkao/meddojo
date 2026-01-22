'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useGameStore } from '@/lib/store/gameStore';
import type { TranscriptMessage } from '@/types/database';

interface ChatInterfaceProps {
  onSendMessage: (message: string) => void;
  disabled?: boolean;
}

export function ChatInterface({ onSendMessage, disabled }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const transcript = useGameStore((state) => state.transcript);
  const isSending = useGameStore((state) => state.isSending);
  const isPatientSpeaking = useGameStore((state) => state.isPatientSpeaking);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript]);

  // Focus input when not disabled
  useEffect(() => {
    if (!disabled && !isSending && inputRef.current) {
      inputRef.current.focus();
    }
  }, [disabled, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !disabled && !isSending) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  const toggleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Voice input is not supported in this browser.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setInput((prev) => prev + (prev ? ' ' : '') + text);
    };

    recognition.start();
  };

  const isInputDisabled = disabled || isSending || isPatientSpeaking;

  return (
    <div className="flex flex-col h-full bg-background border rounded-lg">
      {/* Transcript */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {transcript.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}
          {isSending && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Patient is thinking...</span>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input area */}
      <form onSubmit={handleSubmit} className="p-4 border-t">
        <div className="flex gap-2">
          <Button
            type="button"
            variant={isListening ? 'destructive' : 'outline'}
            size="icon"
            onClick={toggleVoiceInput}
            disabled={isInputDisabled}
            className="shrink-0"
          >
            {isListening ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </Button>
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isPatientSpeaking
                ? 'Wait for patient to finish...'
                : 'Type your response...'
            }
            disabled={isInputDisabled}
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={isInputDisabled || !input.trim()}
            className="shrink-0"
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        {isListening && (
          <p className="text-sm text-muted-foreground mt-2 animate-pulse">
            Listening... Speak now.
          </p>
        )}
      </form>
    </div>
  );
}

function MessageBubble({ message }: { message: TranscriptMessage }) {
  const isPatient = message.role === 'patient';
  const isSystem = message.role === 'system';

  if (isSystem) {
    return (
      <div className="text-center text-sm text-muted-foreground italic py-2">
        {message.content}
      </div>
    );
  }

  return (
    <div
      className={cn('flex', isPatient ? 'justify-start' : 'justify-end')}
    >
      <div
        className={cn(
          'max-w-[80%] rounded-lg px-4 py-2',
          isPatient
            ? 'bg-muted text-foreground'
            : 'bg-primary text-primary-foreground'
        )}
      >
        <p className="text-sm font-medium mb-1">
          {isPatient ? 'Patient' : 'You'}
        </p>
        <p className="whitespace-pre-wrap">{message.content}</p>
        {message.action && (
          <p className="text-xs mt-1 opacity-70 italic">{message.action}</p>
        )}
      </div>
    </div>
  );
}
