import { apiRequest } from "./client";

const formatDate = (value) => {
  if (!value) return "-";
  const str = String(value);
  // Avoid UTC off-by-one shift for pure YYYY-MM-DD date strings
  const dateOnlyMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    return `${dateOnlyMatch[2]}/${dateOnlyMatch[3]}/${dateOnlyMatch[1]}`;
  }
  const date = new Date(str);
  if (Number.isNaN(date.getTime())) return str;
  return date.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });
};

const toIsoDateInput = (value) => {
  if (!value) return "";
  const str = String(value);
  const dateOnlyMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (dateOnlyMatch) return `${dateOnlyMatch[1]}-${dateOnlyMatch[2]}-${dateOnlyMatch[3]}`;
  const date = new Date(str);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatMoney = (value) => {
  if (value === undefined || value === null || value === "") return "-";
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return String(value);
  return `$${numeric.toFixed(2)}`;
};

export const normalizeSingleSubscriber = (subscriber) => ({
  id: subscriber.id,
  userId: subscriber.user_id,
  uuid: subscriber.uuid,
  name: subscriber.full_name || subscriber.name || subscriber.email || "Unnamed user",
  email: subscriber.email || "",
  plan: subscriber.billing_type || subscriber.current_plan || subscriber.plan_type || "-",
  signUpDate: formatDate(subscriber.sign_up_date || subscriber.created_at),
  nextPayment: formatDate(subscriber.next_payment),
  lastActive: formatDateTime(subscriber.last_time_active),
  status: subscriber.account_status || subscriber.status || "-",
  price: formatMoney(subscriber.price),
  discountPeriod: subscriber.discount_period || "0",
  discountAmount: subscriber.discount_amount || "0",
  state: subscriber.state || "-",
  platform: subscriber.platform || "-",
  locked: subscriber.locked ? "Yes" : "No",
  notes: subscriber.notes || "",
  raw: subscriber,
});


export const normalizeTeamSubscriber = (subscriber) => ({
  id: subscriber.id,
  userId: subscriber.user_id,
  teamId: subscriber.team_id,
  uuid: subscriber.uuid,
  name: subscriber.team_name || subscriber.full_name || subscriber.name || subscriber.email || "Unnamed team",
  company: subscriber.team_name || subscriber.company || "-",
  email: subscriber.email || "",
  phone: subscriber.phone || "-",
  dateSubscr: formatDate(subscriber.sign_up_date || subscriber.created_at),
  signUpDate: formatDate(subscriber.sign_up_date || subscriber.created_at),
  nextPayment: formatDate(subscriber.next_payment),
  lastActive: formatDateTime(subscriber.last_time_active),
  status: subscriber.account_status || subscriber.status || "-",
  currentPlan: subscriber.current_plan || subscriber.plan_type || "-",
  activeDrivers: subscriber.active_drivers ?? 0,
  driverLimit: subscriber.driver_limit ?? 0,
  price: formatMoney(subscriber.price),
  discountPeriod: subscriber.discount_period || "0",
  discountAmount: subscriber.discount_amount || "0",
  state: subscriber.state || "-",
  platform: subscriber.platform || "-",
  locked: subscriber.locked ? "Yes" : "No",
  notes: subscriber.notes || "",
  raw: subscriber,
});
export const normalizeFleetAccount = (fleet) => ({
  id: fleet.id,
  uuid: fleet.uuid,
  userId: fleet.user_id,
  teamId: fleet.team_id,
  name: fleet.full_name || fleet.company_name || fleet.email || "Unnamed fleet",
  company: fleet.company_name || "",
  email: fleet.email || "",
  phone: fleet.phone || "",
  dateSubscr: formatDate(fleet.sign_up_date || fleet.created_at),
  signUpDate: formatDate(fleet.sign_up_date || fleet.created_at),
  signUpDateInput: toIsoDateInput(fleet.sign_up_date || fleet.created_at),
  nextPayment: formatDate(fleet.next_payment_date),
  nextPaymentInput: toIsoDateInput(fleet.next_payment_date),
  lastActive: formatDateTime(fleet.last_time_active),
  status: fleet.status || "ACTIVE",
  driverAllowance: fleet.driver_allowance ?? 100,
  activeDrivers: fleet.active_drivers ?? 0,
  price: fleet.price !== undefined && fleet.price !== null ? Number(fleet.price).toFixed(2) : "0.00",
  priceFormatted: formatMoney(fleet.price),
  billingType: fleet.billing_type || "MONTHLY",
  discountPeriod: fleet.discount_period || "0",
  discountAmount: fleet.discount_amount || "0",
  state: fleet.state || "",
  platform: fleet.platform || "Stripe",
  locked: fleet.locked ? "Yes" : "No",
  notes: fleet.notes || "",
  stripeCustomerId: fleet.stripe_customer_id || "",
  stripeSubscriptionId: fleet.stripe_subscription_id || "",
  stripeInvoiceUrl: fleet.stripe_invoice_url || "",
  stripeSyncStatus: fleet.stripe_sync_status || "PENDING",
  stripeSyncError: fleet.stripe_sync_error || "",
  welcomeEmailSentAt: fleet.welcome_email_sent_at || null,
  raw: fleet,
});

const normalizeList = (response, normalizer) => {
  const data = response?.data ?? response?.results ?? response;
  const items = Array.isArray(data) ? data : data?.results || [];
  return {
    items: items.map(normalizer),
    count: response?.count ?? data?.count ?? items.length,
    totalDrivers: response?.total_drivers ?? 0,
  };
};

export const subscribersApi = {
  async listSingle({ search } = {}) {
    const response = await apiRequest("/api/v1/admin/subscribers/single/", {
      query: { search },
    });
    return normalizeList(response, normalizeSingleSubscriber);
  },

  async retrieveSingle(id) {
    const response = await apiRequest(`/api/v1/admin/subscribers/single/${id}/`);
    return normalizeSingleSubscriber(response?.data || response);
  },

  async updateSingle(id, payload) {
    const body = {
      email: payload.email,
      status: payload.status,
    };

    if (payload.password) {
      body.password = payload.password;
    }

    const response = await apiRequest(`/api/v1/admin/subscribers/single/${id}/`, {
      method: "PATCH",
      body,
    });
    return normalizeSingleSubscriber(response?.data || response);
  },

  async lockSingle(id) {
    const response = await apiRequest(`/api/v1/admin/subscribers/single/${id}/lock/`, {
      method: "POST",
    });
    return normalizeSingleSubscriber(response?.data || response);
  },

  async unlockSingle(id) {
    const response = await apiRequest(`/api/v1/admin/subscribers/single/${id}/unlock/`, {
      method: "POST",
    });
    return normalizeSingleSubscriber(response?.data || response);
  },

  async listTeams({ search } = {}) {
    const response = await apiRequest("/api/v1/admin/subscribers/teams/", {
      query: { search },
    });
    return normalizeList(response, normalizeTeamSubscriber);
  },

  async retrieveTeam(id) {
    const response = await apiRequest(`/api/v1/admin/subscribers/teams/${id}/`);
    return normalizeTeamSubscriber(response?.data || response);
  },

  async updateTeam(id, payload) {
    const body = {
      email: payload.email,
      status: payload.status,
    };

    if (payload.password) {
      body.password = payload.password;
    }

    const response = await apiRequest(`/api/v1/admin/subscribers/teams/${id}/`, {
      method: "PATCH",
      body,
    });
    return normalizeTeamSubscriber(response?.data || response);
  },

  async deleteTeam(id) {
    return apiRequest(`/api/v1/admin/subscribers/teams/${id}/`, {
      method: "DELETE",
    });
  },

  async lockTeam(id) {
    const response = await apiRequest(`/api/v1/admin/subscribers/teams/${id}/lock/`, {
      method: "POST",
    });
    return normalizeTeamSubscriber(response?.data || response);
  },

  async unlockTeam(id) {
    const response = await apiRequest(`/api/v1/admin/subscribers/teams/${id}/unlock/`, {
      method: "POST",
    });
    return normalizeTeamSubscriber(response?.data || response);
  },

  async listFleets({ search, fromDate, toDate } = {}) {
    const response = await apiRequest("/api/v1/admin/subscribers/fleets/", {
      query: {
        search: search || undefined,
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
      },
    });
    return normalizeList(response, normalizeFleetAccount);
  },

  async createFleet(payload) {
    const response = await apiRequest("/api/v1/admin/subscribers/fleets/", {
      method: "POST",
      body: payload,
    });
    return normalizeFleetAccount(response?.data || response);
  },

  async updateFleet(id, payload) {
    const response = await apiRequest(`/api/v1/admin/subscribers/fleets/${id}/`, {
      method: "PATCH",
      body: payload,
    });
    return normalizeFleetAccount(response?.data || response);
  },

  async deleteFleet(id) {
    return apiRequest(`/api/v1/admin/subscribers/fleets/${id}/`, {
      method: "DELETE",
    });
  },

  async lockFleet(id) {
    const response = await apiRequest(`/api/v1/admin/subscribers/fleets/${id}/lock/`, {
      method: "POST",
    });
    return normalizeFleetAccount(response?.data || response);
  },

  async unlockFleet(id) {
    const response = await apiRequest(`/api/v1/admin/subscribers/fleets/${id}/unlock/`, {
      method: "POST",
    });
    return normalizeFleetAccount(response?.data || response);
  },

  async sendFleetWelcomeEmail(id, password) {
    const body = password ? { password } : {};
    const response = await apiRequest(`/api/v1/admin/subscribers/fleets/${id}/send-welcome-email/`, {
      method: "POST",
      body,
    });
    return {
      message: response?.message || "Welcome email sent.",
      fleet: normalizeFleetAccount(response?.data || response),
    };
  },

  async syncFleetStripe(id) {
    const response = await apiRequest(`/api/v1/admin/subscribers/fleets/${id}/sync-stripe/`, {
      method: "POST",
    });
    return {
      message: response?.message || "Stripe sync triggered.",
      fleet: normalizeFleetAccount(response?.data || response),
    };
  },
};


