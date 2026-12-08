import api from './client';

export const processWhitePageRefund = (id, amount) =>
  api.post(`/white-pages/${id}/refund`, amount ? { amount } : {});

export const resetCustomerWpLimits = (customerId) =>
  api.post(`/white-pages/customers/${customerId}/reset-limits`, {});
