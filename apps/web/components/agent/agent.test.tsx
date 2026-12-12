import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { screen } from "shadow-dom-testing-library";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { SnackbarProvider } from "@/components/ui/Snackbar";
import { AnnouncerProvider } from "@/components/ui/Announcer";
import { AISuggestPanel } from "@/components/ai/AISuggestPanel";
import { HomeComposer } from "@/components/home/HomeComposer";
import { agentText as t, suggestText } from "@/lib/i18n-suggest";
import { ptBR } from "@/lib/i18n";
import { makePlan } from "@/lib/testing/planFixtures";
import type {
  AIStatus,
  AgentTurnRequest,
  AgentTurnResponse,
  CurrentUser,
  SuggestAction,
} from "@/lib/types";
import { AgentBubble } from "./AgentBubble";
import { AgentProvider } from "./AgentContext";
import { AgentPanel } from "./AgentPanel";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/app" }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const getAIStatus = vi.fn<() => Promise<AIStatus>>();
const agentTurn = vi.fn<(request: AgentTurnRequest) => Promise<AgentTurnResponse>>();
const planProject = vi.fn();
const suggestNextSteps = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    getAIStatus: () => getAIStatus(),
    agentTurn: (request: AgentTurnRequest) => agentTurn(request),
    planProject: (...args: unknown[]) => planProject(...args),
    suggestNextSteps: (...args: unknown[]) => suggestNextSteps(...args),
    getCurrentUser: () => Promise.resolve({ id: 5 } as CurrentUser),
    runPlan: () => Promise.reject(new Error("not used")),
  };
});

const { ApiError } = await import("@/lib/api");

const STATUS: AIStatus = {
  enabled: true,
  provider: "mock",
  simulated: true,
  disclaimer: "x",
  agent_enabled: true,
  agent_examples: [{ text: "Viga leve e rígida", template: "viga" }],
  agent_adjustments: [
    { id: "so-metais", label: "Só metais" },
    { id: "mais-barato", label: "Mais barato" },
  ],
};

function answer(overrides: Partial<AgentTurnResponse> = {}): AgentTurnResponse {
  return {
    route: "plan",
    answered_by: "rules",
    answered_line: "Respondido pelas regras do app, sem consultar a IA.",
    template: "viga",
    notice: null,
    lines: ["Encontrei 3 materiais que passam em todos os limites."],
    can_ask_model: true,
    includes_demo: false,
    plan: makePlan(),
    suggestions: null,
    ...overrides,
  };
}

function wrap(node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return (
    <QueryClientProvider client={client}>
      <SnackbarProvider>
        <AnnouncerProvider>
          <AgentProvider>
            {node}
            <AgentBubble />
            <AgentPanel />
          </AgentProvider>
        </AnnouncerProvider>
      </SnackbarProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  push.mockReset();
  agentTurn.mockReset();
  planProject.mockReset();
  suggestNextSteps.mockReset();
  getAIStatus.mockReset();
  getAIStatus.mockResolvedValue(STATUS);
  window.localStorage.clear();
  window.sessionStorage.clear();
});

async function openPanel(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: t.bubble }));
  return screen.findByRole("dialog", { name: t.title });
}

describe("A bolinha do assistente (D-266)", () => {
  it("is not there while the server keeps the agent off", async () => {
    getAIStatus.mockResolvedValue({ ...STATUS, agent_enabled: false });
    render(wrap(null));
    await waitFor(() => expect(getAIStatus).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: t.bubble })).toBeNull();
  });

  it("opens the panel, fills the box from an example and sends the text", async () => {
    const user = userEvent.setup();
    agentTurn.mockResolvedValue(answer());
    render(wrap(null));
    await openPanel(user);
    await user.click(screen.getByRole("button", { name: "Viga leve e rígida" }));
    expect(screen.getByRole("textbox", { name: t.inputLabel })).toHaveValue("Viga leve e rígida");
    await user.click(screen.getByRole("button", { name: t.send }));
    expect(agentTurn).toHaveBeenCalledWith({ text: "Viga leve e rígida", force_model: false });
    expect(await screen.findByText("Encontrei 3 materiais que passam em todos os limites.")).toBeInTheDocument();
    expect(screen.getByText(t.rulesBadge)).toBeInTheDocument();
    // The box empties once the answer arrived.
    expect(screen.getByRole("textbox", { name: t.inputLabel })).toHaveValue("");
  });

  it("asks the model with the same text on «Não é isso»", async () => {
    const user = userEvent.setup();
    agentTurn.mockResolvedValueOnce(answer()).mockResolvedValueOnce(answer({ answered_by: "model" }));
    render(wrap(null));
    await openPanel(user);
    await user.type(screen.getByRole("textbox", { name: t.inputLabel }), "uma mola");
    await user.click(screen.getByRole("button", { name: t.send }));
    await user.click(await screen.findByRole("button", { name: t.notThis }));
    expect(agentTurn).toHaveBeenLastCalledWith({ text: "uma mola", force_model: true });
    expect(await screen.findByText(t.modelBadge)).toBeInTheDocument();
  });

  it("says when the quota ran out and the rules answered", async () => {
    const user = userEvent.setup();
    agentTurn.mockResolvedValue(
      answer({ notice: "A cota de IA do dia acabou; respondi pelas regras.", can_ask_model: false }),
    );
    render(wrap(null));
    await openPanel(user);
    await user.type(screen.getByRole("textbox", { name: t.inputLabel }), "algo vago");
    await user.click(screen.getByRole("button", { name: t.send }));
    expect(await screen.findByText("A cota de IA do dia acabou; respondi pelas regras.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: t.notThis })).toBeNull();
  });

  it("sends a ready-made adjustment with the conversation's plan", async () => {
    const user = userEvent.setup();
    agentTurn.mockResolvedValue(answer());
    render(wrap(null));
    await openPanel(user);
    await user.type(screen.getByRole("textbox", { name: t.inputLabel }), "viga");
    await user.click(screen.getByRole("button", { name: t.send }));
    await user.click(await screen.findByRole("button", { name: "Só metais" }));
    const request = agentTurn.mock.calls[1]?.[0];
    expect(request?.action).toBe("so-metais");
    expect(request?.plan?.components.length).toBe(makePlan().components.length);
    expect(request?.text).toBeUndefined();
  });

  it("tries again by itself after a 503 and then answers", async () => {
    const user = userEvent.setup();
    agentTurn
      .mockRejectedValueOnce(new ApiError("ocupado", 503, 0))
      .mockRejectedValueOnce(new ApiError("ocupado", 503, 0))
      .mockResolvedValueOnce(answer());
    render(wrap(null));
    await openPanel(user);
    await user.type(screen.getByRole("textbox", { name: t.inputLabel }), "viga");
    await user.click(screen.getByRole("button", { name: t.send }));
    expect(await screen.findByText("Encontrei 3 materiais que passam em todos os limites.")).toBeInTheDocument();
    expect(agentTurn).toHaveBeenCalledTimes(3);
  });

  it("offers «Tentar de novo» after the retries and keeps the text", async () => {
    const user = userEvent.setup();
    agentTurn.mockRejectedValue(new ApiError("ocupado", 503, 0));
    render(wrap(null));
    await openPanel(user);
    await user.type(screen.getByRole("textbox", { name: t.inputLabel }), "viga");
    await user.click(screen.getByRole("button", { name: t.send }));
    expect(await screen.findByText(t.busyGaveUp)).toBeInTheDocument();
    expect(agentTurn).toHaveBeenCalledTimes(3);
    expect(screen.getByRole("textbox", { name: t.inputLabel })).toHaveValue("viga");
    agentTurn.mockResolvedValueOnce(answer());
    await user.click(screen.getByRole("button", { name: t.retry }));
    expect(await screen.findByText("Encontrei 3 materiais que passam em todos os limites.")).toBeInTheDocument();
  });

  it("walks the edge and switches sides with the arrow keys, and keeps the place", async () => {
    render(wrap(null));
    const bubble = await screen.findByRole("button", { name: t.bubble });
    expect(bubble).toHaveAttribute("data-side", "right");
    expect(bubble.style.getPropertyValue("--agent-y")).toBe("1");
    fireEvent.keyDown(bubble, { key: "ArrowLeft" });
    expect(bubble).toHaveAttribute("data-side", "left");
    for (let i = 0; i < 5; i += 1) fireEvent.keyDown(bubble, { key: "ArrowUp" });
    expect(bubble.style.getPropertyValue("--agent-y")).toBe("0.5");
    expect(JSON.parse(window.localStorage.getItem("msai.agent.place") ?? "null")).toEqual({
      side: "left",
      y: 0.5,
    });
  });

  it("rests on the nearest side after a drag, without opening", async () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1000 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    render(wrap(null));
    const bubble = await screen.findByRole("button", { name: t.bubble });
    fireEvent.pointerDown(bubble, { button: 0, pointerId: 1, clientX: 960, clientY: 700 });
    fireEvent.pointerMove(bubble, { pointerId: 1, clientX: 400, clientY: 300 });
    expect(bubble).toHaveAttribute("data-dragging", "true");
    fireEvent.pointerUp(bubble, { pointerId: 1, clientX: 40, clientY: 60 });
    fireEvent.click(bubble);
    expect(bubble).toHaveAttribute("data-side", "left");
    expect(screen.queryByRole("dialog", { name: t.title })).toBeNull();
  });

  it("asks for the screen's suggestions and applies an action only on its click", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn<(action: SuggestAction) => void>();
    const action: SuggestAction = { type: "search", label: "Buscar alumínio", q: "alumínio" };
    agentTurn.mockResolvedValue(
      answer({
        route: "suggest",
        plan: null,
        can_ask_model: false,
        lines: [],
        suggestions: {
          tool: "catalogo",
          summary: "Dois caminhos para esta tela.",
          suggestions: [{ title: "Refinar a busca", body: "Procure pela família.", actions: [action] }],
          rejected: [],
          degraded: false,
          cached: false,
          notice: null,
          provider: "mock",
          simulated: true,
          disclaimer: "",
        },
      }),
    );
    render(
      wrap(<AISuggestPanel tool="catalogo" context={{ q: "aço" }} onAction={onAction} actions={["search"]} />),
    );
    await openPanel(user);
    // The screen's own panel gave its place to the bubble.
    expect(screen.queryByRole("button", { name: suggestText.button })).toBeNull();
    await user.click(screen.getByRole("button", { name: t.suggestScreen }));
    expect(agentTurn).toHaveBeenCalledWith({ tool: "catalogo", context: { q: "aço" } });
    expect(await screen.findByText("Dois caminhos para esta tela.")).toBeInTheDocument();
    expect(onAction).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Buscar alumínio" }));
    expect(onAction).toHaveBeenCalledWith(action);
  });

  it("says what is kept and sends the screen along with the text (D-268)", async () => {
    const user = userEvent.setup();
    agentTurn.mockResolvedValue(answer());
    render(wrap(<AISuggestPanel tool="catalogo" context={{ q: "aço" }} onAction={vi.fn()} actions={["search"]} />));
    await openPanel(user);
    expect(screen.getByText(t.logNotice)).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: t.inputLabel }), "uma mola");
    await user.click(screen.getByRole("button", { name: t.send }));
    expect(agentTurn).toHaveBeenCalledWith({ text: "uma mola", force_model: false, tool: "catalogo" });
  });

  it("keeps the old panel on a screen when the agent is off", async () => {
    getAIStatus.mockResolvedValue({ ...STATUS, agent_enabled: false });
    render(wrap(<AISuggestPanel tool="catalogo" context={{}} onAction={vi.fn()} />));
    expect(await screen.findByRole("button", { name: suggestText.button })).toBeInTheDocument();
  });

  it("hands the Início's request to the bubble instead of answering on the page", async () => {
    const user = userEvent.setup();
    agentTurn.mockResolvedValue(answer());
    render(wrap(<HomeComposer />));
    await screen.findByRole("button", { name: t.bubble });
    await user.type(screen.getByRole("textbox", { name: ptBR.home.composer.label }), "roupa de esqui");
    await user.click(screen.getByRole("button", { name: ptBR.home.composer.submit }));
    expect(await screen.findByRole("dialog", { name: t.title })).toBeInTheDocument();
    await waitFor(() => expect(agentTurn).toHaveBeenCalledWith({ text: "roupa de esqui", force_model: false }));
    expect(planProject).not.toHaveBeenCalled();
  });

  it("keeps the conversation in the tab across a remount", async () => {
    const user = userEvent.setup();
    agentTurn.mockResolvedValue(answer());
    const first = render(wrap(null));
    await openPanel(user);
    await user.type(screen.getByRole("textbox", { name: t.inputLabel }), "viga");
    await user.click(screen.getByRole("button", { name: t.send }));
    await screen.findByText("Encontrei 3 materiais que passam em todos os limites.");
    first.unmount();
    await act(async () => {
      render(wrap(null));
    });
    await openPanel(user);
    expect(screen.getByText("Encontrei 3 materiais que passam em todos os limites.")).toBeInTheDocument();
  });
});
