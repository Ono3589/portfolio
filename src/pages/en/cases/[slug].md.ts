import { aiCasePaths, caseMdRoute } from '../../../lib/endpoints';

export const getStaticPaths = aiCasePaths('en');
export const GET = caseMdRoute('en');
