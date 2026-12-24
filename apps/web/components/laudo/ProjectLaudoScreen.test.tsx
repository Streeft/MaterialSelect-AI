import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { laudoText as t } from "@/lib/i18n-laudo";
import { describeViolations, findA11yViolations } from "@/lib/testing/axe";
import type { IssuedLaudo, LaudoInputs } from "@/lib/api";
import { SnackbarProvider } from "@/components/ui/Snackbar";

const getAssembly = vi.fn();
const issue = vi.fn<(id: number, inputs: LaudoInputs) => Promise<IssuedLaudo>>();
const issued: IssuedLaudo = {
  id: 3,
  study_id: null,
  assembly_id: 5,
  subject_kind: "projeto",
  study_name: "Mesa",
  version: 1,
  engineer_name: "Ana Souza",
  engineer_title: "Engenheira",
  engineer_registration: "CREA-SP 1",
  art_number: null,
  city: "São Carlos",
  issue_date: "2026-12-23",
  client_name: null,
  client_project: null,
  content_sha256: "a".repeat(64),
  short_code: "AAAA-AAAA-AAAA",
  verify_url: "http://api/api/laudos/verificar/x",
  issued_at: "2026-12-23T13:00:00Z",
};
let versions: IssuedLaudo[] = [];

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getAssembly: (id: number) => getAssembly(id),
  listProjectLaudoVersions: () => Promise.resolve([...versions]),
  issueProjectLaudo: (id: number, inputs: LaudoInputs) => issue(id, inputs),
  listLaudoDeliveries: () => Promise.resolve([]),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/projetos/5/laudo",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const { ProjectLaudoScreen } = await import("./LaudoScreen");

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SnackbarProvider>
        <ProjectLaudoScreen projectId={5} />
      </SnackbarProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  versions = [];
  getAssembly.mockReset().mockResolvedValue({ id: 5, name: "Mesa", part_count: 2 });
  issue.mockReset().mockImplementation(() => {
    versions = [issued];
    return Promise.resolve(issued);
  });
});

describe("laudo do projeto (D-304)", () => {
  it("previews, issues and lists, without what only a study has", async () => {
    const { container } = mount();
    expect(await screen.findByRole("heading", { level: 1, name: t.project.title })).toBeVisible();
    expect(screen.queryByText(t.partMass)).toBeNull();
    expect(screen.queryByRole("link", { name: t.docx })).toBeNull();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(new RegExp(`^${t.engineerName}`)), "Ana Souza");
    await user.type(screen.getByLabelText(new RegExp(`^${t.engineerTitleField}`)), "Engenheira");
    await user.type(screen.getByLabelText(new RegExp(`^${t.registration}`)), "CREA-SP 1");
    await user.type(screen.getByLabelText(new RegExp(`^${t.city}`)), "São Carlos");
    expect(screen.getByRole("link", { name: t.preview })).toHaveAttribute(
      "href",
      expect.stringMatching(/\/api\/exports\/projetos\/5\/laudo\/previa\.html\?.*responsavel=Ana/),
    );

    await user.click(screen.getByRole("button", { name: t.issue }));
    expect(screen.getByText(t.project.confirmMessage)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: t.confirmLabel }));
    await waitFor(() => expect(issue).toHaveBeenCalledWith(5, expect.objectContaining({ city: "São Carlos" })));

    const open = await screen.findByRole("link", { name: t.openLabel(1) });
    expect(open).toHaveAttribute(
      "href",
      expect.stringContaining("/api/exports/projetos/5/laudo/versoes/1.html"),
    );
    // D-305: the editable copies of an issued version, from what was frozen.
    for (const [name, format] of [
      [t.versionWordLabel(1), "docx"],
      [t.versionPptxLabel(1), "pptx"],
    ] as const) {
      expect(screen.getByRole("link", { name })).toHaveAttribute(
        "href",
        expect.stringContaining(`/api/exports/projetos/5/laudo/versoes/1.${format}`),
      );
    }
    expect(screen.getByRole("button", { name: t.sendLabel(1) })).toBeEnabled();
    const violations = await findA11yViolations(container);
    expect(violations, describeViolations(violations)).toEqual([]);
  }, 15_000);

  it("says that a project with no parts cannot be issued", async () => {
    getAssembly.mockResolvedValue({ id: 5, name: "Vazio", part_count: 0 });
    mount();
    expect(await screen.findByText(t.project.noParts)).toBeVisible();
    expect(screen.getByRole("button", { name: t.issue })).toBeDisabled();
  });
});
