import { type Page, type Locator, expect } from '@playwright/test';

/**
 * NavBar — shared component object.
 *
 * Composed into page objects that need navigation,
 * not extended — composition over inheritance.
 *
 * Usage in a page object:
 *   this.nav = new NavBar(page);
 *   await this.nav.goTo('suites');
 */
export class NavBar {
  private readonly page: Page;
  readonly root: Locator;
  readonly logo: Locator;
  readonly links: Record<string, Locator>;
  readonly userAvatar: Locator;
  readonly notificationBell: Locator;

  constructor(page: Page) {
    this.page = page;
    this.root = page.getByTestId('main-nav');
    this.logo = page.getByTestId('nav-logo');
    this.userAvatar = page.getByTestId('nav-user-avatar');
    this.notificationBell = page.getByTestId('nav-notifications');

    this.links = {
      dashboard: page.getByTestId('nav-dashboard'),
      projects: page.getByTestId('nav-projects'),
      suites: page.getByTestId('nav-suites'),
      runs: page.getByTestId('nav-runs'),
      settings: page.getByTestId('nav-settings'),
    };
  }

  async goTo(section: keyof typeof this.links): Promise<void> {
    await this.links[section].click();
    await this.page.waitForLoadState('networkidle');
  }

  async assertActiveLink(section: keyof typeof this.links): Promise<void> {
    await expect(this.links[section]).toHaveAttribute('aria-current', 'page');
  }

  async isVisible(): Promise<boolean> {
    return this.root.isVisible();
  }
}
