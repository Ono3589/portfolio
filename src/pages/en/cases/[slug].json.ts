import { aiCasePaths, caseJsonRoute } from '../../../lib/endpoints';

export const getStaticPaths = aiCasePaths('en');
export const GET = caseJsonRoute('en');
