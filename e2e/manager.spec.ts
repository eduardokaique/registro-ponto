import { test, expect } from "@playwright/test";

async function loginManager(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.fill('input[type="email"]', "gestor@empresa.com");
  await page.fill('input[type="password"]', "senha123");
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/admin/);
}

test.describe("Painel do gestor", () => {
  test("exibe cards de resumo e tabela de funcionários", async ({ page }) => {
    await loginManager(page);
    // Verifica cards de resumo (texto dos cards de contagem)
    await expect(page.locator("p.text-xs", { hasText: "Trabalhando" }).first()).toBeVisible();
    await expect(page.locator("p.text-xs", { hasText: "Sem registro" }).first()).toBeVisible();
    // Verifica tabela de funcionários
    await expect(page.locator("text=João Silva")).toBeVisible();
  });

  test("link para gerenciar funcionários existe", async ({ page }) => {
    await loginManager(page);
    await page.click("text=Gerenciar funcionários");
    await expect(page).toHaveURL(/\/admin\/funcionarios/);
    await expect(page.locator("text=Novo funcionário")).toBeVisible();
  });

  test("cria novo funcionário", async ({ page }) => {
    await loginManager(page);
    await page.goto("/admin/funcionarios");

    await page.fill('input[type="text"]', "Maria Teste");        // Nome
    await page.fill('input[type="email"]', "maria.teste@empresa.com");
    // Departamento (segundo input text)
    const deptInput = page.locator('input[type="text"]').nth(1);
    await deptInput.fill("QA");
    await page.fill('input[type="password"]', "senha123");

    await page.click("button:has-text('Criar funcionário')");

    // Após criar, a tabela deve mostrar o novo funcionário
    await expect(page.locator("text=Maria Teste")).toBeVisible({ timeout: 5000 });
  });

  test("exportar CSV dispara download", async ({ page }) => {
    await loginManager(page);

    const downloadPromise = page.waitForEvent("download");
    await page.click("text=Exportar CSV");
    await page.click("text=Baixar CSV");
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^ponto_.+\.csv$/);
  });
});
