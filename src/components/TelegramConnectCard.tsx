import React, { useState } from 'react';
import { Send, Copy, Check, Unlink, RefreshCw, ExternalLink } from 'lucide-react';
import { auth } from '../lib/firebase';
import { useLanguage } from '../contexts/LanguageContext';
import type { UserProfile } from '../types';
import { Button, Card, Badge } from './ui';

interface TelegramConnectCardProps {
  profile: UserProfile | null;
  onShowToast: (message: string, type: 'success' | 'error') => void;
}

interface LinkCodeResponse {
  code: string;
  expiresAt: number;
  botUsername: string | null;
  deepLink: string | null;
}

export default function TelegramConnectCard({
  profile,
  onShowToast,
}: TelegramConnectCardProps) {
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);
  const [linkData, setLinkData] = useState<LinkCodeResponse | null>(null);
  const [copiedField, setCopiedField] = useState<'code' | 'cmd' | null>(null);

  const isConnected = Boolean(profile?.telegramChatId);

  const getIdToken = async (): Promise<string> => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error(t.telegram.loginRequired);
    }
    return currentUser.getIdToken();
  };

  const handleGenerateCode = async () => {
    setIsLoading(true);
    try {
      const token = await getIdToken();
      const response = await fetch('/api/telegram-link', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(t.telegram.apiNotFound);
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || t.telegram.codeFailed);
      }

      setLinkData(data as LinkCodeResponse);
      onShowToast(t.telegram.codeGenerated, 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : t.telegram.codeFailed;
      onShowToast(message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setIsLoading(true);
    try {
      const token = await getIdToken();
      const response = await fetch('/api/telegram-link', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(t.telegram.disconnectFailed);
      }

      setLinkData(null);
      onShowToast(t.telegram.disconnectSuccess, 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : t.telegram.disconnectFailed;
      onShowToast(message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async (text: string, field: 'code' | 'cmd') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      onShowToast(t.telegram.copyFailed, 'error');
    }
  };

  return (
    <Card padding="none" className="p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Left: Icon + Title + Status */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-100 dark:border-sky-900/60 flex items-center justify-center flex-shrink-0">
            <Send className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <h3 className="text-sm font-bold text-ink truncate">
              {t.telegram.title}
            </h3>
            {isConnected ? (
              <Badge variant="success" shape="pill" bordered>
                <Check className="w-3 h-3" />
                {profile?.telegramUsername ? `@${profile.telegramUsername}` : t.telegram.connectedBadge}
              </Badge>
            ) : (
              <Badge variant="neutral" shape="pill">
                {t.telegram.notConnectedBadge}
              </Badge>
            )}
          </div>
        </div>

        {/* Right: Action Controls */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-end">
          {isConnected ? (
            <Button
              id="btn-disconnect-telegram"
              variant="outline"
              size="sm"
              onClick={handleDisconnect}
              isLoading={isLoading}
              leftIcon={<Unlink className="w-3.5 h-3.5" />}
              className="border-danger-border bg-danger-soft text-danger-text hover:opacity-90"
            >
              {t.telegram.disconnectBtn}
            </Button>
          ) : linkData ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(`/link ${linkData.code}`, 'cmd')}
                title={t.telegram.copyCommand}
                className="bg-muted-surface font-medium"
              >
                <span className="font-mono font-bold tracking-wider text-ink">
                  /link {linkData.code}
                </span>
                {copiedField === 'cmd' ? <Check className="w-3.5 h-3.5 text-success-text" /> : <Copy className="w-3.5 h-3.5 text-subtle" />}
              </Button>

              {linkData.deepLink && (
                <a
                  href={linkData.deepLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={linkData.botUsername ? `@${linkData.botUsername}` : undefined}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t.telegram.openBot}
                </a>
              )}

              <Button
                variant="outline"
                size="icon"
                onClick={handleGenerateCode}
                disabled={isLoading}
                title={t.telegram.newCode}
                aria-label={t.telegram.newCode}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
            </>
          ) : (
            <Button
              id="btn-connect-telegram"
              size="sm"
              onClick={handleGenerateCode}
              isLoading={isLoading}
              leftIcon={<Send className="w-3.5 h-3.5" />}
              className="w-full sm:w-auto bg-sky-600 hover:bg-sky-700"
            >
              {t.telegram.connectBtn}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
