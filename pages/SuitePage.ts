import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export interface SuiteFormData {
  name: string;
  description?: string;
  projectId?: string;
}

export class SuitePage extends BasePage {
  // Suite list view
  readonly createButton: Locator;
  readonly suiteList: Locator;
  readonly suiteCard: (name: string) => Locator;

  // Create/Edit form
  readonly form: Locator;
  readonly nameInput: Locator;
  readonly descriptionInput: Locator;
  readonly projectDropdown: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;

  // Validation errors
  readonly nameError: Locator;
  readonly nameMaxLengthError: Locator;

  // Delete flow
  readonly deleteButton: (name: string) => Locator;
  readonly deleteConfirmModal: Locator;
  readonly deleteConfirmButton: Locator;
  readonly deleteCancelButton: Locator;

  constructor(page: Page) {
    super(page);

    this.createButton = page.getByTestId('create-suite-button');
    this.suiteList = page.getByTestId('suite-list');
    this.suiteCard = (name) => page.getByTestId(`suite-card-${name}`);

    this.form = page.getByTestId('suite-form');
    this.nameInput = page.getByTestId('suite-name-input');
    this.descriptionInput = page.getByTestId('suite-description-input');
    this.projectDropdown = page.getByTestId('suite-project-select');
    this.saveButton = page.getByTestId('suite-save-button');
    this.cancelButton = page.getByTestId('suite-cancel-button');

    this.nameError = page.getByTestId('suite-name-required-error');
    this.nameMaxLengthError = page.getByTestId('suite-name-maxlength-error');

    this.deleteButton = (name) =>
      page.getByTestId(`suite-card-${name}`).getByTestId('suite-delete-btn');
    this.deleteConfirmModal = page.getByTestId('delete-confirm-modal');
    this.deleteConfirmButton = page.getByTestId('delete-confirm-button');
    this.deleteCancelButton = page.getByTestId('delete-cancel-button');
  }

  get url(): string {
    return '/suites';
  }

  /** Fill and submit the create suite form */
  async createSuite(data: SuiteFormData): Promise<void> {
    await this.createButton.click();
    await expect(this.form).toBeVisible();

    await this.nameInput.fill(data.name);
    if (data.description) {
      await this.descriptionInput.fill(data.description);
    }
    if (data.projectId) {
      await this.projectDropdown.selectOption(data.projectId);
    }
    await this.saveButton.click();
  }

  /** Submit the form with empty name to trigger validation */
  async submitEmptyForm(): Promise<void> {
    await this.createButton.click();
    await expect(this.form).toBeVisible();
    await this.saveButton.click();
  }

  /** Delete a suite by name with confirmation */
  async deleteSuite(name: string): Promise<void> {
    await this.deleteButton(name).click();
    await expect(this.deleteConfirmModal).toBeVisible();
    await this.deleteConfirmButton.click();
    await expect(this.deleteConfirmModal).toBeHidden();
  }

  /** Assert suite card appears in the list */
  async assertSuiteExists(name: string): Promise<void> {
    await expect(this.suiteCard(name)).toBeVisible({ timeout: 5_000 });
  }

  /** Assert suite card does NOT appear */
  async assertSuiteDeleted(name: string): Promise<void> {
    await expect(this.suiteCard(name)).not.toBeVisible({ timeout: 5_000 });
  }
}
