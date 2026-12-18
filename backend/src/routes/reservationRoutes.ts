import { Hono } from 'hono';
import {
  getGuests,
  createGuest,
  updateGuest,
  getReservations,
  createReservation,
  updateReservation,
  checkoutReservation,
  deleteReservation,
  getReservationKycImage,
} from '../controllers/reservationController';

const reservationRoutes = new Hono();

// Guest routes
reservationRoutes.get('/guests', getGuests);
reservationRoutes.post('/guests', createGuest);
reservationRoutes.patch('/guests/:id', updateGuest);

// Reservation routes
reservationRoutes.get('/', getReservations);
reservationRoutes.get('/:id/kyc/:side', getReservationKycImage); // Lazy-load KYC images
reservationRoutes.post('/', createReservation);
reservationRoutes.patch('/:id', updateReservation);
reservationRoutes.post('/:id/checkout', checkoutReservation);
reservationRoutes.patch('/:id/checkout', checkoutReservation);
reservationRoutes.delete('/:id', deleteReservation);

export default reservationRoutes;
