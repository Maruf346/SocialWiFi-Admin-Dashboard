import { apiRequest } from "./client";

const normalizeCoupon = (coupon) => ({
  id: coupon.id,
  code: coupon.code || "",
  description: coupon.description || "",
  discountType: coupon.discount_type || "PERCENTAGE",
  discountValue: coupon.discount_value !== undefined ? String(coupon.discount_value) : "0",
  duration: coupon.duration || "ONCE",
  durationInMonths: coupon.duration_in_months ?? "",
  applicablePlanType: coupon.applicable_plan_type || "ALL",
  maxRedemptions: coupon.max_redemptions ?? "",
  timesRedeemed: coupon.times_redeemed ?? 0,
  validFrom: coupon.valid_from || "",
  validUntil: coupon.valid_until ? String(coupon.valid_until).slice(0, 10) : "",
  isActive: coupon.is_active !== false,
  stripeCouponId: coupon.stripe_coupon_id || "",
  stripePromotionCodeId: coupon.stripe_promotion_code_id || "",
  discountPeriodLabel: coupon.discount_period_label || "",
  discountAmountLabel: coupon.discount_amount_label || "",
  createdByEmail: coupon.created_by_email || "",
  createdAt: coupon.created_at || "",
});

export const couponsApi = {
  async list({ search, applicablePlanType, isActive } = {}) {
    const response = await apiRequest("/api/v1/admin/coupons/", {
      query: {
        search: search || undefined,
        applicable_plan_type: applicablePlanType || undefined,
        is_active: isActive !== undefined && isActive !== "" ? isActive : undefined,
      },
    });
    const items = Array.isArray(response?.data) ? response.data : [];
    return {
      items: items.map(normalizeCoupon),
      count: response?.count ?? items.length,
    };
  },

  async create(payload) {
    const response = await apiRequest("/api/v1/admin/coupons/", {
      method: "POST",
      body: payload,
    });
    return normalizeCoupon(response?.data || response);
  },

  async update(id, payload) {
    const response = await apiRequest(`/api/v1/admin/coupons/${id}/`, {
      method: "PATCH",
      body: payload,
    });
    return normalizeCoupon(response?.data || response);
  },

  async remove(id) {
    return apiRequest(`/api/v1/admin/coupons/${id}/`, {
      method: "DELETE",
    });
  },

  async toggleActive(id) {
    const response = await apiRequest(`/api/v1/admin/coupons/${id}/toggle-active/`, {
      method: "POST",
    });
    return normalizeCoupon(response?.data || response);
  },

  async listRedemptions(id) {
    const response = await apiRequest(`/api/v1/admin/coupons/${id}/redemptions/`);
    return Array.isArray(response?.data) ? response.data : [];
  },
};

