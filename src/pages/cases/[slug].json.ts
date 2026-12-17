import { aiCasePaths, caseJsonRoute } from '../../lib/endpoints';

export const getStaticPaths = aiCasePaths('de');
export const GET = caseJsonRoute('de');
