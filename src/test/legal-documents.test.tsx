import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useState } from "react";
import { FooterFields } from "@/components/SiteContentEditor";
import { parseSiteContent } from "@/lib/site-content";

afterEach(cleanup);

function Editor() {
  const [site, setSite] = useState(parseSiteContent({}));
  return <FooterFields site={site} onChange={setSite} brandName="HEAVEN EX NIHILO" />;
}

describe("editable legal documents", () => {
  it("previews edited content with current brand and vigency date without executing HTML", () => {
    render(<Editor />);
    fireEvent.change(screen.getByLabelText("Contenido · Términos de venta"), { target: { value: '1. Compras\nTexto de {marca}\n\n<script>alert(1)</script>' } });
    fireEvent.change(screen.getByLabelText("Fecha de vigencia · Términos de venta"), { target: { value: "2026-12-27" } });
    fireEvent.click(screen.getByRole("button", { name: "Previsualizar Términos de venta" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("Texto de HEAVEN EX NIHILO")).toBeInTheDocument();
    expect(dialog.getByText("HEAVEN EX NIHILO · Vigente desde el 27/12/2026")).toBeInTheDocument();
    expect(dialog.getByText("<script>alert(1)</script>")).toBeInTheDocument();
    expect(screen.getByRole("dialog").querySelector("script")).toBeNull();
  });
});