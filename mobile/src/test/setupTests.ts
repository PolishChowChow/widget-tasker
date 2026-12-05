import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

// Tests read Polish texts: pin the "device" language (tests that need another one override it).
jest.mock('@/i18n/deviceLocale', () => ({ deviceLocale: jest.fn(() => 'pl-PL') }));

afterEach(async () => {
  await mockAsyncStorage.clear();
});

// No garbage-collection timers in tests: with the default gcTime (5 min) Jest cannot exit.
jest.mock('@/lib/queryClient', () => {
  const { QueryClient } = jest.requireActual('@tanstack/react-query');
  return {
    createQueryClient: () =>
      new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } }),
  };
});
