import { api, uploadFile } from './api';
import { createEventAdminService } from '../core/events';
import { createRegistrationAdminService } from '../core/registrations';
import { createCheckinAdminService } from '../core/checkins';
import { createReviewAdminService } from '../core/reviews';
import { createTicketAdminService } from '../core/tickets';

export const eventService = createEventAdminService(api);
export const registrationService = createRegistrationAdminService(api);
export const checkinService = createCheckinAdminService(api);
export const reviewService = createReviewAdminService(api, uploadFile);
export const ticketService = createTicketAdminService(api);
