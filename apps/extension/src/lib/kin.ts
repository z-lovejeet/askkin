// Side panel Firebase/AI bootstrap (D10: user-initiated flows run here, offscreen runs the guard).
import { initKin } from '@askkin/shared/firebase';
import { env } from './env';
export const kin = initKin(env, { context: 'extension' });
