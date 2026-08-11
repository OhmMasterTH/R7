import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { authController } from '../controllers/authController.js';
import { eventController } from '../controllers/eventController.js';
import { bookingController } from '../controllers/bookingController.js';
import { checkinController } from '../controllers/checkinController.js';
import { shopController } from '../controllers/shopController.js';
import { memberController } from '../controllers/memberController.js';
import { adminController } from '../controllers/adminController.js';
import { analyticsController } from '../controllers/analyticsController.js';
import { uploadController } from '../controllers/uploadController.js';
import { uploadImage, uploadAny } from '../middleware/upload.js';
import { newsRepo, memberRepo } from '../repositories/index.js';
import { settingsService } from '../services/settingsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import type { Request, Response } from 'express';
import type { RoleCode } from '../types/index.js';

const router = Router();

const STAFF: RoleCode[] = ['super_admin', 'admin', 'staff', 'cashier', 'checker'];
const MANAGER: RoleCode[] = ['super_admin', 'admin'];

// ---- Health ----
router.get('/health', (_req, res) => res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } }));

// ---- Analytics (public tracking, gated by consent on client side) ----
router.post('/analytics/track', analyticsController.track);

// ---- Public ----
router.get('/settings/profile', asyncHandler(async (_req: Request, res: Response) => res.json({ success: true, data: settingsService.profile() })));
router.get('/news', asyncHandler(async (req: Request, res: Response) => res.json({ success: true, data: newsRepo.list({ status: 'published' }) })));
router.get('/news/:slug', asyncHandler(async (req: Request, res: Response) => res.json({ success: true, data: newsRepo.findBySlug(String(req.params.slug)) })));
router.get('/tiers', asyncHandler(async (_req: Request, res: Response) => res.json({ success: true, data: memberRepo.tiers() })));

// Auth
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/social', authController.social);
router.post('/auth/google', authController.googleCallback);
router.post('/auth/line', authController.lineCallback);
router.get('/auth/social-links', authController.socialLinks);
router.get('/auth/me', auth(), authController.me);

// Events (public)
router.get('/events', eventController.list);
router.get('/event-categories', eventController.categories);
router.get('/events/:slug', eventController.detail);

// Shop (public)
router.get('/shop/categories', shopController.categories);
router.get('/shop/products', shopController.products);
router.get('/shop/products/:id', shopController.product);
router.post('/shop/cart/summary', shopController.cartSummary);

// ---- Member/User account (auth required) ----
router.get('/member/profile', auth(), memberController.profile);
router.put('/member/profile', auth(), memberController.updateProfile);
router.put('/member/change-password', auth(), memberController.changePassword);
router.get('/member/points', auth(), memberController.points);
router.get('/member/bookings', auth(), memberController.bookings);
router.get('/member/orders', auth(), memberController.orders);
router.get('/member/qr-card', auth(), memberController.qrCard);
router.get('/member/notifications', auth(), memberController.notifications);

// Bookings (auth required to book)
router.post('/booking/preview', auth(), bookingController.preview);
router.post('/booking', auth(), bookingController.create);
router.get('/booking/group/template', auth(), bookingController.groupTemplate);
router.post('/booking/group/upload', auth(), uploadAny.single('file'), bookingController.groupUpload);
router.get('/booking/my', auth(), bookingController.my);
router.get('/booking/:bookingNo', auth(), bookingController.detail);
router.post('/booking/:bookingNo/cancel', auth(), bookingController.cancel);
router.post('/booking/:bookingNo/pay', auth(), bookingController.pay);
router.get('/booking/:bookingNo/ticket/:ticketId/pdf', auth(), bookingController.downloadTicket);
router.post('/waiting', auth(), bookingController.joinWaiting);
router.get('/waiting/my', auth(), bookingController.waitingStatus);

// Shop orders (auth)
router.post('/shop/checkout', auth(), shopController.checkout);
router.get('/shop/orders', auth(), shopController.orders);
router.get('/shop/orders/:orderNo', auth(), shopController.orderDetail);
router.post('/shop/orders/:orderNo/pay', auth(), shopController.confirmPay);

// Uploads (auth)
router.post('/upload/image', auth(), uploadImage.single('file'), uploadController.image);
router.post('/upload/file', auth(), uploadAny.single('file'), uploadController.file);

// ---- Admin (staff+ roles) ----
router.get('/admin/dashboard', auth(STAFF), adminController.dashboard);
router.get('/admin/attendance', auth(STAFF), adminController.attendance);

// Bookings
router.get('/admin/bookings', auth(STAFF), adminController.bookings);
router.get('/admin/bookings/calendar', auth(STAFF), adminController.bookingsCalendar);
router.get('/admin/bookings/:bookingNo', auth(STAFF), adminController.bookingDetail);
router.post('/admin/bookings/:id/approve', auth(MANAGER), adminController.approveBooking);
router.post('/admin/bookings/:id/reject', auth(MANAGER), adminController.rejectBooking);
router.post('/admin/bookings/:bookingNo/cancel', auth(['super_admin','admin','staff','cashier']), adminController.cancelBooking);
router.post('/admin/bookings/:id/refund', auth(MANAGER), adminController.refundBooking);

// Tickets / QR
router.get('/admin/tickets/:id', auth(STAFF), adminController.ticketDetail);
router.post('/admin/tickets/:id/regenerate', auth(MANAGER), adminController.regenerateTicketQr);

// Check-in
router.post('/admin/checkin/scan', auth(STAFF), checkinController.scan);
router.get('/admin/checkin/logs', auth(STAFF), checkinController.logs);

// Waiting list
router.get('/admin/waiting', auth(MANAGER), adminController.waiting);
router.post('/admin/waiting', auth(MANAGER), adminController.joinWaitingAdmin);
router.post('/admin/waiting/:id/action', auth(MANAGER), adminController.waitingAction);
  router.get('/admin/waiting/:id/card', auth(STAFF), adminController.waitingCard);
  router.get('/admin/waiting/:id/rounds', auth(STAFF), adminController.waitingRounds);
  router.post('/admin/waiting/:id/redeem', auth(STAFF), adminController.waitingRedeem);

// Members
router.get('/admin/members', auth(STAFF), adminController.members);
router.get('/admin/members/:id', auth(STAFF), adminController.memberDetail);
router.put('/admin/members/:id', auth(MANAGER), adminController.updateMember);
router.post('/admin/members/:id/tier', auth(MANAGER), adminController.setTier);
router.post('/admin/members/:id/points', auth(MANAGER), adminController.adjustPoints);
router.post('/admin/members/:id/reset-password', auth(MANAGER), adminController.resetPassword);

// Users / roles
router.get('/admin/users', auth(MANAGER), adminController.users);
router.get('/admin/roles', auth(MANAGER), adminController.roles);
router.post('/admin/users', auth(MANAGER), adminController.createUser);
router.post('/admin/users/:id/toggle', auth(MANAGER), adminController.toggleUser);

// Events admin
router.post('/admin/events', auth(MANAGER), eventController.create);
router.put('/admin/events/:id', auth(MANAGER), eventController.update);
router.delete('/admin/events/:id', auth(MANAGER), eventController.remove);
router.get('/admin/events', auth(STAFF), adminController.eventsAdmin);
router.post('/admin/events/:id/rounds', auth(MANAGER), eventController.addRound);
router.put('/admin/rounds/:rid', auth(MANAGER), eventController.updateRound);
router.delete('/admin/rounds/:rid', auth(MANAGER), eventController.removeRound);

// Shop admin
router.get('/admin/products', auth(STAFF), adminController.products);
router.post('/admin/products', auth(MANAGER), shopController.createProduct);
router.put('/admin/products/:id', auth(MANAGER), shopController.updateProduct);
router.delete('/admin/products/:id', auth(MANAGER), shopController.removeProduct);
router.post('/admin/categories', auth(MANAGER), shopController.createCategory);
router.put('/admin/categories/:id', auth(MANAGER), shopController.updateCategory);
router.delete('/admin/categories/:id', auth(MANAGER), shopController.removeCategory);
router.get('/admin/coupons', auth(STAFF), shopController.coupons);
router.post('/admin/coupons', auth(MANAGER), shopController.createCoupon);
router.put('/admin/coupons/:id', auth(MANAGER), shopController.updateCoupon);
router.delete('/admin/coupons/:id', auth(MANAGER), shopController.removeCoupon);
router.get('/admin/orders', auth(STAFF), shopController.allOrders);
router.put('/admin/orders/:id', auth(STAFF), shopController.updateOrder);
router.get('/admin/orders/export', auth(MANAGER), shopController.exportOrders);

// News admin
router.get('/admin/news', auth(STAFF), adminController.news);
router.post('/admin/news', auth(MANAGER), adminController.createNews);
router.put('/admin/news/:id', auth(MANAGER), adminController.updateNews);
router.delete('/admin/news/:id', auth(MANAGER), adminController.removeNews);

// Reports
router.get('/admin/reports/bookings', auth(STAFF), adminController.reportBookings);
router.get('/admin/reports/checkins', auth(STAFF), adminController.reportCheckins);
router.get('/admin/reports/sales', auth(STAFF), adminController.reportSales);
router.get('/admin/reports/waiting', auth(STAFF), adminController.reportWaiting);
router.get('/admin/reports/points', auth(STAFF), adminController.reportPoints);
router.get('/admin/reports/export/:name', auth(STAFF), adminController.exportReport);

// Settings
router.get('/admin/settings', auth(MANAGER), adminController.settings);
router.put('/admin/settings', auth(MANAGER), adminController.updateSettings);
router.post('/admin/notification/test', auth(MANAGER), adminController.sendTestNotification);
router.post('/admin/group/upload', auth(STAFF), uploadAny.single('file'), adminController.uploadGroupVisitor);

// Activity
router.get('/admin/activity', auth(MANAGER), adminController.activityLogs);

// Analytics (admin)
router.get('/admin/analytics', auth(STAFF), analyticsController.summary);
router.get('/admin/analytics/recent', auth(STAFF), analyticsController.recent);

export default router;
