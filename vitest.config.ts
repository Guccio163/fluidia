import { configDefaults, defineConfig } from 'vitest/config';

// Testy bazy potrzebują emulatora, więc mają osobną komendę: npm run test:firebase
export default defineConfig({
  test: { exclude: [...configDefaults.exclude, ...(process.env.FIRESTORE_EMULATOR_HOST ? [] : ['tests/firebase/**'])] },
});
