'use client';

import { useState } from 'react';
import { Hand, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useGameStore } from '@/lib/store/gameStore';
import type { AvailableAction } from '@/types/database';

interface ActionPanelProps {
  actions: AvailableAction[];
  onAction: (action: AvailableAction) => void;
  disabled?: boolean;
}

export function ActionPanel({ actions, onAction, disabled }: ActionPanelProps) {
  const [recentAction, setRecentAction] = useState<string | null>(null);
  const isSending = useGameStore((state) => state.isSending);
  const isPatientSpeaking = useGameStore((state) => state.isPatientSpeaking);

  const verbalActions = actions.filter((a) => a.type === 'verbal');
  const nonverbalActions = actions.filter((a) => a.type === 'nonverbal');

  const handleAction = (action: AvailableAction) => {
    if (disabled || isSending || isPatientSpeaking) return;

    setRecentAction(action.id);
    onAction(action);

    // Clear highlight after animation
    setTimeout(() => setRecentAction(null), 500);
  };

  const isDisabled = disabled || isSending || isPatientSpeaking;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="nonverbal" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="nonverbal" className="text-xs">
              <Hand className="w-3 h-3 mr-1" />
              Non-verbal
            </TabsTrigger>
            <TabsTrigger value="verbal" className="text-xs">
              <MessageSquare className="w-3 h-3 mr-1" />
              Verbal
            </TabsTrigger>
          </TabsList>

          <TabsContent value="nonverbal" className="mt-3">
            <div className="grid grid-cols-2 gap-2">
              {nonverbalActions.map((action) => (
                <ActionButton
                  key={action.id}
                  action={action}
                  onClick={() => handleAction(action)}
                  disabled={isDisabled}
                  isRecent={recentAction === action.id}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="verbal" className="mt-3">
            <div className="space-y-2">
              {verbalActions.map((action) => (
                <ActionButton
                  key={action.id}
                  action={action}
                  onClick={() => handleAction(action)}
                  disabled={isDisabled}
                  isRecent={recentAction === action.id}
                  fullWidth
                />
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

interface ActionButtonProps {
  action: AvailableAction;
  onClick: () => void;
  disabled?: boolean;
  isRecent?: boolean;
  fullWidth?: boolean;
}

function ActionButton({
  action,
  onClick,
  disabled,
  isRecent,
  fullWidth,
}: ActionButtonProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'h-auto py-2 px-3 text-left justify-start transition-all',
        fullWidth && 'w-full',
        isRecent && 'ring-2 ring-primary ring-offset-2 bg-primary/5'
      )}
    >
      <div className="flex flex-col items-start gap-0.5">
        <span className="text-xs font-medium">{action.label}</span>
        <span className="text-[10px] text-muted-foreground">
          {action.description}
        </span>
      </div>
    </Button>
  );
}
