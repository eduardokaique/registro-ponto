import { test, expect, request } from "@playwright/test";

const EMPLOYEE_EMAIL = "funcionario@empresa.com";

// Limpa registros do dia para garantir estado inicial limpo
async function cleanupRecords() {
  const ctx = await request.newContext({ baseURL: "http://localhost:3000" });
  await ctx.delete(`/api/test/cleanup?email=${EMPLOYEE_EMAIL}`);
  await ctx.dispose();
}

// Helper: login como funcionário
async function loginEmployee(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.fill('input[type="email"]', EMPLOYEE_EMAIL);
  await page.fill('input[type="password"]', "senha123");
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/dashboard/);
}

test.describe("Registro de ponto", () => {
  test.beforeEach(async () => {
    await cleanupRecords();
  });

  test("exibe botão Entrada habilitado no início do dia", async ({ page }) => {
    await loginEmployee(page);
    const btnEntrada = page.locator("button", { hasText: "Entrada" });
    await expect(btnEntrada).toBeEnabled();
  });

  test("botões inválidos estão desabilitados antes da entrada", async ({ page }) => {
    await loginEmployee(page);
    await expect(page.locator("button", { hasText: "Saída" })).toBeDisabled();
    await expect(page.locator("button", { hasText: "Início de Pausa" })).toBeDisabled();
    await expect(page.locator("button", { hasText: "Fim de Pausa" })).toBeDisabled();
  });

  test("bate entrada e exibe confirmação", async ({ page }) => {
    await page.context().grantPermissions(["geolocation"]);
    await page.context().setGeolocation({ latitude: -23.55, longitude: -46.63 });

    await loginEmployee(page);
    await page.click("button:has-text('Entrada')");
    await expect(page.locator("text=Entrada registrada com sucesso")).toBeVisible({ timeout: 5000 });
  });

  test("campo de observação envia junto com o registro", async ({ page }) => {
    await page.context().grantPermissions(["geolocation"]);
    await page.context().setGeolocation({ latitude: -23.55, longitude: -46.63 });

    await loginEmployee(page);
    await page.fill('input[placeholder*="home office"]', "home office hoje");
    await page.click("button:has-text('Entrada')");
    await expect(page.locator("text=Entrada registrada com sucesso")).toBeVisible({ timeout: 5000 });
    await expect(page.locator('input[placeholder*="home office"]')).toHaveValue("");
  });
});
