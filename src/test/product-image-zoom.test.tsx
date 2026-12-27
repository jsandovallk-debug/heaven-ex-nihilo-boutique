import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProductImageZoom } from "@/components/ProductImageZoom";

afterEach(cleanup);

describe("product photo zoom", () => {
  it("keeps the photo opened even when leaving the card restores its front", () => {
    const front = { path: "front.jpg", alt: "Frente" };
    const back = { path: "back.jpg", alt: "Espalda" };
    const view = render(<ProductImageZoom image={back} title="Camisa" />);
    fireEvent.click(screen.getByRole("button", { name: "Ampliar foto de Camisa" }));
    view.rerender(<ProductImageZoom image={front} title="Camisa" />);
    expect(within(screen.getByRole("dialog")).getByRole("img", { name: "Espalda" })).toHaveAttribute("src", "/api/public/img/back.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Cerrar foto" }));
    fireEvent.click(screen.getByRole("button", { name: "Ampliar foto de Camisa" }));
    expect(within(screen.getByRole("dialog")).getByRole("img", { name: "Frente" })).toHaveAttribute("src", "/api/public/img/front.jpg");
  });
});