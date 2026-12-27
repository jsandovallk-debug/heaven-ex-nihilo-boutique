import { describe, expect, it } from "vitest";
import { authDestination, canReplaceProof, profileSchema, validateProof } from "@/lib/customer";
describe("customer account rules", () => {
  it("only permits replacing a pending proof", () => {
    expect(canReplaceProof("pendiente")).toBe(true);
    for (const status of ["verificado", "enviado", "cancelado", "unknown"])
      expect(canReplaceProof(status)).toBe(false);
  });
  it("returns checkout after login and never accepts an external destination", () => {
    expect(authDestination("/pagar")).toBe("/pagar");
    expect(authDestination("https://evil.example")).toBe("/mi-cuenta");
    expect(authDestination("//evil.example")).toBe("/mi-cuenta");
  });
  it("requires the manually selected ZOOM office and shipping data", () => {
    const profile = {
      full_name: "Cliente Heaven",
      phone: "04120000000",
      identity_document: "V12345678",
      shipping_address: "Dirección de oficina",
      shipping_state: "Miranda",
      shipping_city: "Caracas",
      zoom_office: "Oficina indicada por cliente",
    };
    expect(profileSchema.safeParse(profile).success).toBe(true);
    expect(profileSchema.safeParse({ ...profile, zoom_office: "" }).success).toBe(false);
  });
  it("accepts image or PDF proofs up to 5 MB and rejects other files", () => {
    expect(validateProof(new File(["pdf"], "proof.pdf", { type: "application/pdf" })).size).toBe(3);
    expect(() =>
      validateProof(new File(["exe"], "proof.exe", { type: "application/octet-stream" })),
    ).toThrow();
    expect(() => validateProof(new File([], "empty.png", { type: "image/png" }))).toThrow();
    expect(() =>
      validateProof(
        new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.png", { type: "image/png" }),
      ),
    ).toThrow();
  });
});
