import { Hono } from 'hono';
import { createJobPosting, getJobPostings, submitApplication, getApplications } from '../controllers/hrController';

const hrRoutes = new Hono();
hrRoutes.get('/jobs', getJobPostings);
hrRoutes.post('/jobs', createJobPosting);
hrRoutes.post('/applications', submitApplication);
hrRoutes.get('/applications', getApplications);

export default hrRoutes;
