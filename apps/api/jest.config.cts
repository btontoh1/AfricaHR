module.exports = {
  displayName: 'api',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }]
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/api',
  // @react-pdf/renderer is ESM-only and Jest's transform can't parse it -
  // pulled in transitively via @africahr/finance-feature's barrel
  // (FinanceReportPdfService) now that CeoDashboardService imports
  // FinanceReportsService from it. Same stub finance-feature's own jest
  // config uses - see that stub's doc comment.
  moduleNameMapper: {
    '^@react-pdf/renderer$': '<rootDir>/../../libs/finance/feature/tools/test/react-pdf-renderer.stub.ts',
  },
};
