import { describe, expect, it } from "vitest";
import { ROUTES } from "./routes";

describe("routes", () => {
  it("makes exactly the site's 21 pages", () => {
    expect(ROUTES.map((r) => r.path).sort()).toEqual(
      [
        "/",
        "/download/",
        "/rules/",
        "/privacy/",
        "/terms/",
        "/reset-password/",
        "/confirm-email/",
        "/pt/",
        "/pt/baixar/",
        "/pt/regras/",
        "/pt/privacidade/",
        "/pt/termos/",
        "/pt/redefinir-senha/",
        "/pt/confirmar-email/",
        "/es/",
        "/es/descargar/",
        "/es/reglas/",
        "/es/privacidad/",
        "/es/terminos/",
        "/es/restablecer-contrasena/",
        "/es/confirmar-correo/",
      ].sort(),
    );
    expect(new Set(ROUTES.map((r) => r.path)).size).toBe(21);
  });
});
