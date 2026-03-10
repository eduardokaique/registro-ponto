import { test, expect } from "@playwright/test";

test.describe("Autenticação", () => {
  test("redireciona / para /login quando não autenticado", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
  });

  test("exibe erro com credenciais inválidas", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "naoexiste@empresa.com");
    await page.fill('input[type="password"]', "senhaerrada");
    await page.click('button[type="submit"]');
    await expect(page.locator("text=E-mail ou senha inválidos")).toBeVisible();
  });

  test("funcionário faz login e vai para /dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "funcionario@empresa.com");
    await page.fill('input[type="password"]', "senha123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.locator("text=Olá, João Silva")).toBeVisible();
  });

  test("gestor faz login e vai para /admin", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "gestor@empresa.com");
    await page.fill('input[type="password"]', "senha123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.locator("text=Painel do Gestor")).toBeVisible();
  });

  test("funcionário logado não acessa /admin (redireciona)", async ({ page }) => {
    // Login como funcionário
    await page.goto("/login");
    await page.fill('input[type="email"]', "funcionario@empresa.com");
    await page.fill('input[type="password"]', "senha123");
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard/);

    // Tenta acessar /admin
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
