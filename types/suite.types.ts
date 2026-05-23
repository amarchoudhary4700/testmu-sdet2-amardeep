export type SuiteStatus = 'draft' | 'active' | 'archived';

export interface TestSuite {
  id: string;
  name: string;
  status: SuiteStatus;
  testCount: number;
  createdAt: string;
  ownerId: string;
}

export interface CreateTestSuitePayload {
  name: string;
  projectId: string;
  ownerId: string;
}
