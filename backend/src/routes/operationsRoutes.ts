import { Hono } from 'hono';
import { getHousekeepingTasks, createHousekeepingTask, getInventory, addInventoryItem } from '../controllers/operationsController';

const operationsRoutes = new Hono();
operationsRoutes.get('/housekeeping', getHousekeepingTasks);
operationsRoutes.post('/housekeeping', createHousekeepingTask);
operationsRoutes.get('/inventory', getInventory);
operationsRoutes.post('/inventory', addInventoryItem);

export default operationsRoutes;
