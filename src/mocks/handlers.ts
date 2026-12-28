import { jobsHandlers } from './jobsHandlers';
import { candidatesHandlers } from './candidatesHandlers';
import { assessmentsHandlers } from './assessmentsHandlers';
import { analyticsHandlers } from './analyticsHandlers';

export const handlers = [
  ...jobsHandlers,
  ...candidatesHandlers,
  ...assessmentsHandlers,
  ...analyticsHandlers,
];
