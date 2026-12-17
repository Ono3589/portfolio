import { makePage } from '@keystatic/astro/ui';
import config from '../../keystatic.config';

/** Keystatic-Oberfläche für die Online-Version. Läuft komplett im Browser, spricht mit /api/keystatic. */
export default makePage(config);
