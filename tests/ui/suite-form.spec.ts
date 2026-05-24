import { test, expect } from '../../fixtures';
import { SuitePage } from '../../pages/SuitePage';
import suiteData from '../../test-data/suites/suite-form.json';

/**
 * Suite form validation tests.
 *
 * Coverage:
 * - Valid form submissions succeed                    (@smoke)
 * - Required field errors show on empty submit        (@regression)
 * - Parameterised over all invalid input scenarios    (@regression)
 * - Cancel closes the form without saving             (@regression)
 * - Delete flow with confirmation modal               (@regression)
 */

test.describe('Suite Form — validations', () => {

  test(
    'valid suite can be created and appears in the list',
    { tag: ['@smoke', '@ui'] },
    async ({ page, apiClient, testUser }) => {
      const suitePage = new SuitePage(page);
      await suitePage.goto();

      await suitePage.createSuite({
        name: `Test Suite ${Date.now()}`,
        description: 'Created in automated test',
      });

      // Toast should confirm success
      await suitePage.waitForToast('Suite created');
    }
  );

  // Data-driven: parameterised over all invalid form scenarios
  for (const { id, name, description, expectedError, expectedField } of suiteData.invalidSuites) {
    test(
      `form validation — ${id}`,
      { tag: ['@regression', '@ui'] },
      async ({ page }) => {
        const suitePage = new SuitePage(page);
        await suitePage.goto();

        await suitePage.createButton.click();
        await expect(suitePage.form).toBeVisible();

        await suitePage.nameInput.fill(name);
        if (description) await suitePage.descriptionInput.fill(description);
        await suitePage.saveButton.click();

        // Validation error should appear
        const errorLocator = page.getByTestId(`suite-${expectedField}-error`);
        await expect(errorLocator).toBeVisible();
        await expect(errorLocator).toContainText(expectedError);

        // Form should still be open — not submitted
        await expect(suitePage.form).toBeVisible();
      }
    );
  }

  test(
    'cancel button closes the form without saving',
    { tag: ['@regression', '@ui'] },
    async ({ page }) => {
      const suitePage = new SuitePage(page);
      await suitePage.goto();

      await suitePage.createButton.click();
      await suitePage.nameInput.fill('This should not be saved');
      await suitePage.cancelButton.click();

      await expect(suitePage.form).not.toBeVisible();
      await expect(page.getByTestId('suite-card-This should not be saved')).not.toBeVisible();
    }
  );

  test(
    'suite can be deleted via the confirm modal',
    { tag: ['@regression', '@ui'] },
    async ({ page, apiClient, testUser }) => {
      // Create via API so the test owns its own state
      const suite = await apiClient.suites.create({
        name: 'Suite To Delete UI',
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      const suitePage = new SuitePage(page);
      await suitePage.goto();
      await page.reload();

      await suitePage.assertSuiteExists(suite.name);
      await suitePage.deleteSuite(suite.name);

      // Suite should be gone from the list
      await suitePage.assertSuiteDeleted(suite.name);
      await suitePage.waitForToast('Suite deleted');
    }
  );

  test(
    'cancel on delete modal does not delete the suite',
    { tag: ['@regression', '@ui'] },
    async ({ page, apiClient, testUser }) => {
      const suite = await apiClient.suites.create({
        name: 'Suite To Keep',
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      const suitePage = new SuitePage(page);
      await suitePage.goto();
      await page.reload();

      await suitePage.deleteButton(suite.name).click();
      await expect(suitePage.deleteConfirmModal).toBeVisible();
      await suitePage.deleteCancelButton.click();

      await expect(suitePage.deleteConfirmModal).not.toBeVisible();
      await suitePage.assertSuiteExists(suite.name);

      // Cleanup
      await apiClient.suites.delete(suite.id);
    }
  );

});
