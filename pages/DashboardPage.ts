import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class DashboardPage extends BasePage {
  // Header / nav
  readonly userMenu: Locator;
  readonly userMenuEmail: Locator;
  readonly logoutButton: Locator;
  readonly navProjects: Locator;
  readonly navSuites: Locator;
  readonly navRuns: Locator;

  // Main content
  readonly welcomeBanner: Locator;
  readonly statsCard: (label: string) => Locator;
  readonly recentRunsList: Locator;
  readonly recentRunItem: (name: string) => Locator;
  readonly createSuiteButton: Locator;
  readonly suiteSearchInput: Locator;
  readonly suiteTable: Locator;
  readonly suiteRow: (name: string) => Locator;
  readonly emptySuiteState: Locator;

  constructor(page: Page) {
    super(page);

    this.userMenu = page.getByTestId('user-menu-trigger');
    this.userMenuEmail = page.getByTestId('user-menu-email');
    this.logoutButton = page.getByTestId('logout-button');
    this.navProjects = page.getByTestId('nav-projects');
    this.navSuites = page.getByTestId('nav-suites');
    this.navRuns = page.getByTestId('nav-runs');

    this.welcomeBanner = page.getByTestId('dashboard-welcome');
    this.statsCard = (label) =>
      page.getByTestId(`stats-card-${label.toLowerCase().replace(/\s+/g, '-')}`);
    this.recentRunsList = page.getByTestId('recent-runs-list');
    this.recentRunItem = (name) => page.getByTestId(`run-item-${name}`);
    this.createSuiteButton = page.getByTestId('create-suite-cta');
    this.suiteSearchInput = page.getByTestId('suite-search');
    this.suiteTable = page.getByTestId('suite-table');
    this.suiteRow = (name) =>
      page.getByTestId('suite-table').getByRole('row', { name });
    this.emptySuiteState = page.getByTestId('suite-empty-state');
  }

  get url(): string {
    return '/dashboard';
  }

  /** Open user menu and click logout */
  async logout(): Promise<void> {
    await this.userMenu.click();
    await this.logoutButton.click();
    await this.page.waitForURL('**/login');
  }

  /** Get the logged-in user's email from the user menu */
  async getLoggedInEmail(): Promise<string> {
    await this.userMenu.click();
    const email = await this.userMenuEmail.innerText();
    await this.page.keyboard.press('Escape'); // close menu
    return email;
  }

  /** Search for a suite by name */
  async searchSuite(name: string): Promise<void> {
    await this.suiteSearchInput.fill(name);
    await this.page.waitForTimeout(300); // debounce
    await this.waitForPageLoad();
  }

  /** Assert a suite row is visible in the table */
  async assertSuiteVisible(name: string): Promise<void> {
    await expect(this.suiteRow(name)).toBeVisible({ timeout: 5_000 });
  }

  /** Assert a suite row is NOT in the table */
  async assertSuiteNotVisible(name: string): Promise<void> {
    await expect(this.suiteRow(name)).not.toBeVisible();
  }

  /** Get the status badge text for a suite row */
  async getSuiteStatus(name: string): Promise<string> {
    const row = this.suiteRow(name);
    return row.getByTestId('suite-status-badge').innerText();
  }

  /** Navigate to suites list via nav */
  async goToSuites(): Promise<void> {
    await this.navSuites.click();
    await this.page.waitForURL('**/suites');
  }
}
