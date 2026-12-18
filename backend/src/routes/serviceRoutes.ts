import { Hono } from 'hono';
import { createServiceRequest, getServiceRequests, updateServiceRequestStatus, askChatbot } from '../controllers/serviceController';

const serviceRoutes = new Hono();
serviceRoutes.get('/requests', getServiceRequests);
serviceRoutes.post('/requests', createServiceRequest);
serviceRoutes.patch('/requests/:id', updateServiceRequestStatus);
serviceRoutes.post('/chatbot', askChatbot);

export default serviceRoutes;
