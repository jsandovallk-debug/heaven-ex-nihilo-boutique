import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProductCardPhotos } from "@/components/ProductCardPhotos";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, params, ...props }: { children: React.ReactNode; params: { handle: string } }) => <a {...props} href={`/product/${params.handle}`}>{children}</a>,
}));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const images = [{ path: "back.jpg", alt: "Espalda protagonista" }, { path: "front.jpg", alt: "Frente" }, { path: "tag.jpg", alt: "Etiqueta" }];
const props = { images, title: "Camisa", handle: "camisa", hoverBack: true, zoom: true, soldOut: false };
function loadedOpposite() {
  const opposite = screen.getByAltText("Frente");
  fireEvent.load(opposite);
  return opposite;
}

describe("catalog views", () => {
  it("recognizes a photo that finished loading before hydration", () => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(800);
    render(<ProductCardPhotos {...props} />);
    expect(screen.getByRole("button", { name: "Vista 2 de Camisa" })).toBeEnabled();
  });
  it("keeps the owner's protagonist first and alternates without following the product link", () => {
    const parentClick = vi.fn();
    render(<div onClick={parentClick}><ProductCardPhotos {...props} /></div>);
    expect(screen.getByAltText("Espalda protagonista")).toHaveAttribute("aria-hidden", "false");
    expect(screen.queryByAltText("Etiqueta")).not.toBeInTheDocument();
    const opposite = loadedOpposite();
    fireEvent.click(screen.getByRole("button", { name: "Vista 2 de Camisa" }));
    expect(parentClick).not.toHaveBeenCalled();
    expect(opposite).toHaveAttribute("aria-hidden", "false");
    expect(screen.getByRole("button", { name: "Vista 2 de Camisa" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Ampliar foto de Camisa" }));
    expect(within(screen.getByRole("dialog")).getByRole("img", { name: "Frente" })).toHaveAttribute("src", "/api/public/img/front.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Cerrar foto" }));
    fireEvent.click(screen.getByRole("button", { name: "Vista 1 de Camisa" }));
    expect(opposite).toHaveAttribute("aria-hidden", "true");
  });
  it("changes only on desktop mouse hover and respects the saved hover switch", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    const view = render(<ProductCardPhotos {...props} />);
    const opposite = loadedOpposite();
    const area = screen.getByTestId("product-card-photos");
    const enter = (pointerType: string) => {
      const event = new Event("pointerover", { bubbles: true });
      Object.defineProperty(event, "pointerType", { value: pointerType });
      fireEvent(area, event);
    };
    enter("touch");
    expect(opposite).toHaveAttribute("aria-hidden", "true");
    enter("mouse");
    expect(opposite).toHaveAttribute("aria-hidden", "false");
    fireEvent.pointerLeave(area);
    expect(opposite).toHaveAttribute("aria-hidden", "true");
    view.rerender(<ProductCardPhotos {...props} hoverBack={false} />);
    enter("mouse");
    expect(opposite).toHaveAttribute("aria-hidden", "true");
  });
  it("has no view badge or controls for a single image and avoids displaying a failed opposite", () => {
    const view = render(<ProductCardPhotos {...props} images={[images[0]!]} />);
    expect(screen.queryByText("Frente / Espalda")).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Vistas de Camisa" })).not.toBeInTheDocument();
    view.rerender(<ProductCardPhotos {...props} />);
    const opposite = loadedOpposite();
    fireEvent.click(screen.getByRole("button", { name: "Vista 2 de Camisa" }));
    fireEvent.error(opposite);
    expect(screen.getByAltText("Espalda protagonista")).toHaveAttribute("aria-hidden", "false");
    expect(screen.getByRole("button", { name: "Vista 2 de Camisa" })).toBeDisabled();
  });
});