import api from './client';

export const authApi = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }).then((r) => r.data),
  register: (data: { full_name: string; email: string; password: string; phone?: string }) =>
    api.post('/auth/register', data).then((r) => r.data),
  social: (data: { provider: string; access_token: string; email?: string; id?: string; name?: string; picture?: string }) =>
    api.post('/auth/social', data).then((r) => r.data),
  socialLinks: () => api.get('/auth/social-links').then((r) => r.data),
  googleLogin: (code: string) => api.post('/auth/google', { code }).then((r) => r.data),
  lineLogin: (code: string) => api.post('/auth/line', { code }).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const eventsApi = {
  list: (params?: { type?: string; search?: string; category?: string; page?: number; limit?: number; featured?: boolean; exhibition_kind?: 'permanent' | 'special' }) =>
    api.get('/events', { params }).then((r) => r.data),
  detail: (slug: string) => api.get(`/events/${slug}`).then((r) => r.data),
  categories: () => api.get('/event-categories').then((r) => r.data),
};

export const shopApi = {
  products: (params?: { category?: string | number; search?: string; page?: number; limit?: number }) =>
    api.get('/shop/products', { params }).then((r) => r.data),
  product: (id: number) => api.get(`/shop/products/${id}`).then((r) => r.data),
  categories: () => api.get('/shop/categories').then((r) => r.data),
  cartSummary: (items: Array<{ product_id: number; quantity: number }>) =>
    api.post('/shop/cart/summary', { items }).then((r) => r.data),
  checkout: (data: { items: Array<{ product_id: number; quantity: number }>; recipient: string; phone: string; address: string; coupon_code?: string }) =>
    api.post('/shop/checkout', data).then((r) => r.data),
  myOrders: () => api.get('/shop/orders').then((r) => r.data),
  order: (orderNo: string) => api.get(`/shop/orders/${orderNo}`).then((r) => r.data),
  payOrder: (orderNo: string, method: string) => api.post(`/shop/orders/${orderNo}/pay`, { method }).then((r) => r.data),
};

export const bookingApi = {
  preview: (data: Record<string, unknown>) => api.post('/booking/preview', data).then((r) => r.data),
  create: (data: Record<string, unknown>) => api.post('/booking', data).then((r) => r.data),
  my: (status?: string) => api.get('/booking/my', { params: { status } }).then((r) => r.data),
  detail: (bookingNo: string) => api.get(`/booking/${bookingNo}`).then((r) => r.data),
  cancel: (bookingNo: string) => api.post(`/booking/${bookingNo}/cancel`).then((r) => r.data),
  pay: (bookingNo: string, method: string) => api.post(`/booking/${bookingNo}/pay`, { method }).then((r) => r.data),
  joinWaiting: (data: { event_id: number; event_round_id?: number; name?: string; email?: string; phone?: string; quantity?: number }) =>
    api.post('/waiting', data).then((r) => r.data),
  ticketPdf: (bookingNo: string, ticketId: number) =>
    api.get(`/booking/${bookingNo}/ticket/${ticketId}/pdf`, { responseType: 'blob' }).then((r) => r.data),
  groupTemplate: () => api.get('/booking/group/template', { responseType: 'blob' }).then((r) => r.data),
  groupUpload: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/booking/group/upload', fd).then((r) => r.data);
  },
};

export const memberApi = {
  profile: () => api.get('/member/profile').then((r) => r.data),
  updateProfile: (data: Record<string, unknown>) => api.put('/member/profile', data).then((r) => r.data),
  changePassword: (data: { old_password: string; new_password: string }) => api.put('/member/change-password', data).then((r) => r.data),
  points: () => api.get('/member/points').then((r) => r.data),
  bookings: (status?: string) => api.get('/member/bookings', { params: { status } }).then((r) => r.data),
  orders: () => api.get('/member/orders').then((r) => r.data),
  qrCard: () => api.get('/member/qr-card').then((r) => r.data),
};

export const newsApi = {
  list: () => api.get('/news').then((r) => r.data),
  detail: (slug: string) => api.get(`/news/${slug}`).then((r) => r.data),
};

export const settingsApi = {
  profile: () => api.get('/settings/profile').then((r) => r.data),
  tiers: () => api.get('/tiers').then((r) => r.data),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard').then((r) => r.data),
  attendance: (params?: { date?: string; event_id?: number; round_id?: number }) => api.get('/admin/attendance', { params }).then((r) => r.data),
  bookings: (params?: { status?: string; search?: string }) => api.get('/admin/bookings', { params }).then((r) => r.data),
  bookingsCalendar: (params?: { status?: string; from?: string; to?: string }) => api.get('/admin/bookings/calendar', { params }).then((r) => r.data),
  booking: (bookingNo: string) => api.get(`/admin/bookings/${bookingNo}`).then((r) => r.data),
  approveBooking: (id: number) => api.post(`/admin/bookings/${id}/approve`).then((r) => r.data),
  rejectBooking: (id: number, note?: string) => api.post(`/admin/bookings/${id}/reject`, { note }).then((r) => r.data),
  cancelBooking: (bookingNo: string) => api.post(`/admin/bookings/${bookingNo}/cancel`).then((r) => r.data),
  refundBooking: (id: number) => api.post(`/admin/bookings/${id}/refund`).then((r) => r.data),
  scanCheckin: (payload: string, location?: string) => api.post('/admin/checkin/scan', { payload, location }).then((r) => r.data),
  checkinLogs: () => api.get('/admin/checkin/logs').then((r) => r.data),
  waiting: () => api.get('/admin/waiting').then((r) => r.data),
  waitingAction: (id: number, action: string) => api.post(`/admin/waiting/${id}/action`, { action }).then((r) => r.data),
  waitingCard: (id: number) => api.get(`/admin/waiting/${id}/card`).then((r) => r.data),
  waitingRounds: (id: number) => api.get(`/admin/waiting/${id}/rounds`).then((r) => r.data),
  waitingRedeem: (id: number, roundId?: number) => api.post(`/admin/waiting/${id}/redeem`, { round_id: roundId }).then((r) => r.data),
  events: () => api.get('/admin/events').then((r) => r.data),
  createEvent: (data: Record<string, unknown>) => api.post('/admin/events', data).then((r) => r.data),
  updateEvent: (id: number, data: Record<string, unknown>) => api.put(`/admin/events/${id}`, data).then((r) => r.data),
  deleteEvent: (id: number) => api.delete(`/admin/events/${id}`).then((r) => r.data),
  addRound: (eventId: number, data: Record<string, unknown>) => api.post(`/admin/events/${eventId}/rounds`, data).then((r) => r.data),
  deleteRound: (rid: number) => api.delete(`/admin/rounds/${rid}`).then((r) => r.data),
  products: (params?: { search?: string }) => api.get('/admin/products', { params }).then((r) => r.data),
  createProduct: (data: Record<string, unknown>) => api.post('/admin/products', data).then((r) => r.data),
  updateProduct: (id: number, data: Record<string, unknown>) => api.put(`/admin/products/${id}`, data).then((r) => r.data),
  deleteProduct: (id: number) => api.delete(`/admin/products/${id}`).then((r) => r.data),
  orders: (params?: { status?: string; search?: string }) => api.get('/admin/orders', { params }).then((r) => r.data),
  updateOrder: (id: number, data: Record<string, unknown>) => api.put(`/admin/orders/${id}`, data).then((r) => r.data),
  members: (params?: { search?: string }) => api.get('/admin/members', { params }).then((r) => r.data),
  member: (id: number) => api.get(`/admin/members/${id}`).then((r) => r.data),
  updateMember: (id: number, data: Record<string, unknown>) => api.put(`/admin/members/${id}`, data).then((r) => r.data),
  setTier: (id: number, tier_id: number) => api.post(`/admin/members/${id}/tier`, { tier_id }).then((r) => r.data),
  adjustPoints: (id: number, delta: number, note?: string) => api.post(`/admin/members/${id}/points`, { delta, note }).then((r) => r.data),
  resetPassword: (id: number, new_password: string) => api.post(`/admin/members/${id}/reset-password`, { new_password }).then((r) => r.data),
  coupons: () => api.get('/admin/coupons').then((r) => r.data),
  createCoupon: (data: Record<string, unknown>) => api.post('/admin/coupons', data).then((r) => r.data),
  deleteCoupon: (id: number) => api.delete(`/admin/coupons/${id}`).then((r) => r.data),
  news: (page?: number) => api.get('/admin/news', { params: { page } }).then((r) => r.data),
  createNews: (data: Record<string, unknown>) => api.post('/admin/news', data).then((r) => r.data),
  updateNews: (id: number, data: Record<string, unknown>) => api.put(`/admin/news/${id}`, data).then((r) => r.data),
  deleteNews: (id: number) => api.delete(`/admin/news/${id}`).then((r) => r.data),
  reportBookings: (params?: { from?: string; to?: string; status?: string }) => api.get('/admin/reports/bookings', { params }).then((r) => r.data),
  reportSales: (params?: { from?: string; to?: string }) => api.get('/admin/reports/sales', { params }).then((r) => r.data),
  reportCheckins: (params?: { from?: string; to?: string }) => api.get('/admin/reports/checkins', { params }).then((r) => r.data),
  reportWaiting: () => api.get('/admin/reports/waiting').then((r) => r.data),
  reportPoints: () => api.get('/admin/reports/points').then((r) => r.data),
  settings: () => api.get('/admin/settings').then((r) => r.data),
  updateSettings: (data: Record<string, string>) => api.put('/admin/settings', data).then((r) => r.data),
  activity: () => api.get('/admin/activity').then((r) => r.data),
  analytics: () => api.get('/admin/analytics').then((r) => r.data),
  analyticsRecent: (limit?: number) => api.get('/admin/analytics/recent', { params: { limit } }).then((r) => r.data),
  users: () => api.get('/admin/users').then((r) => r.data),
  createUser: (data: Record<string, unknown>) => api.post('/admin/users', data).then((r) => r.data),
  toggleUser: (id: number) => api.post(`/admin/users/${id}/toggle`).then((r) => r.data),
  roles: () => api.get('/admin/roles').then((r) => r.data),
  uploadImage: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/upload/image', fd).then((r) => r.data);
  },
  testNotification: (channel: string, to: string) => api.post('/admin/notification/test', { channel, to }).then((r) => r.data),
};
