"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { getAIStatus } from "@/lib/api";
import type { AIStatus, SuggestAction, SuggestActionType, SuggestTool } from "@/lib/types";

/**
 * What a tool screen tells the bubble (D-266): the same things it used to hand
 * to `AISuggestPanel`. Read when the person presses "Sugerir para esta tela" and
 * when they click an action of the answer — never sent on its own.
 */
export interface AgentScreen {
  tool: SuggestTool;
  context: Record<string, unknown>;
  onAction: (action: SuggestAction) => void;
  actions?: readonly SuggestActionType[];
  linkFor?: (action: SuggestAction) => string | null;
  accepts?: (action: SuggestAction) => boolean;
  disabledReason?: string;
}

/** A request the Início's box hands to the bubble: open it and send this text. */
export interface AgentAsk {
  id: number;
  text: string;
}

interface AgentContextValue {
  /** True only when the server says the bubble answers here (`agent_enabled`). */
  enabled: boolean;
  status: AIStatus | undefined;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Opens the panel and sends `text` as the person's turn. */
  ask: (text: string) => void;
  /** The last `ask`, for the panel to send once. */
  pendingAsk: AgentAsk | null;
  consumeAsk: (id: number) => void;
  register: (id: string, screen: { current: AgentScreen }) => () => void;
  /** The screen registered last that is still mounted, read at the moment of use. */
  currentScreen: () => { id: string; screen: AgentScreen } | null;
  isRegistered: (id: string) => boolean;
  /** Bumped on every (un)registration, so the panel re-reads the screen. */
  screensVersion: number;
}

const AgentContext = createContext<AgentContextValue | null>(null);

/**
 * Mounted once in the authenticated layout. It holds whether the bubble is on,
 * whether its panel is open, and the screens that registered — a list, because
 * a screen may hold two tools and a route change mounts the next screen before
 * the old one leaves.
 */
export function AgentProvider({ children }: { children: ReactNode }) {
  const status = useQuery({ queryKey: ["ai-status"], queryFn: getAIStatus, staleTime: 5 * 60_000 });
  const [open, setOpen] = useState(false);
  const [pendingAsk, setPendingAsk] = useState<AgentAsk | null>(null);
  const [screensVersion, setScreensVersion] = useState(0);
  const screens = useRef<{ id: string; screen: { current: AgentScreen } }[]>([]);
  const nextAsk = useRef(0);

  const register = useCallback((id: string, screen: { current: AgentScreen }) => {
    screens.current = [...screens.current.filter((entry) => entry.id !== id), { id, screen }];
    setScreensVersion((v) => v + 1);
    return () => {
      screens.current = screens.current.filter((entry) => entry.id !== id);
      setScreensVersion((v) => v + 1);
    };
  }, []);

  const currentScreen = useCallback(() => {
    const last = screens.current[screens.current.length - 1];
    return last ? { id: last.id, screen: last.screen.current } : null;
  }, []);

  const isRegistered = useCallback(
    (id: string) => screens.current.some((entry) => entry.id === id),
    [],
  );

  const ask = useCallback((text: string) => {
    nextAsk.current += 1;
    setPendingAsk({ id: nextAsk.current, text });
    setOpen(true);
  }, []);

  const consumeAsk = useCallback((id: number) => {
    setPendingAsk((current) => (current && current.id === id ? null : current));
  }, []);

  const value = useMemo<AgentContextValue>(
    () => ({
      enabled: status.data?.agent_enabled === true,
      status: status.data,
      open,
      setOpen,
      ask,
      pendingAsk,
      consumeAsk,
      register,
      currentScreen,
      isRegistered,
      screensVersion,
    }),
    [status.data, open, ask, pendingAsk, consumeAsk, register, currentScreen, isRegistered, screensVersion],
  );

  return <AgentContext.Provider value={value}>{children}</AgentContext.Provider>;
}

/** The bubble's state, or `null` outside the authenticated layout (tests, the vitrine). */
export function useAgentContext(): AgentContextValue | null {
  return useContext(AgentContext);
}

/**
 * A tool screen's registration. While `active`, the screen is the one the
 * bubble suggests for; the latest props are read at the moment of use, so a
 * screen re-rendering never re-registers. Returns whether the bubble took the
 * screen's place (the caller then draws nothing of its own).
 */
export function useAgentScreen(screen: AgentScreen): boolean {
  const agent = useAgentContext();
  const id = useId();
  const latest = useRef(screen);
  const active = agent?.enabled === true;
  const register = agent?.register;

  useLayoutEffect(() => {
    latest.current = screen;
  });

  useEffect(() => {
    if (!active || !register) return;
    return register(id, latest);
  }, [active, register, id]);

  return active;
}
