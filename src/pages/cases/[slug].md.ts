import { aiCasePaths, caseMdRoute } from '../../lib/endpoints';

export const getStaticPaths = aiCasePaths('de');
export const GET = caseMdRoute('de');
