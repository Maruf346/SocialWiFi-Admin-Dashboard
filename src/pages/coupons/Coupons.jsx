import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Ticket } from "lucide-react";
import { couponsApi } from "../../api/couponsApi";

const emptyForm = () => ({
  code: "",
  description: "",
  discountType: "PERCENTAGE",
  discountValue: "",
  duration: "ONCE",
  durationInMonths: "",
  applicablePlanType: "ALL",
  maxRedemptions: "",
  validUntil: "",
  isActive: true,
});

const generateRandomCode = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "RR";
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
};

const Coupons = () => {
  const [coupons, setCoupons] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [scopeFilter, setScopeFilter] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 2800);
  };

  const fetchCoupons = useCallback(
    () =>
      couponsApi.list({
        search,
        applicablePlanType: scopeFilter,
      }),
    [search, scopeFilter]
  );

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const res = await fetchCoupons();
      setCoupons(res.items);
      setTotalCount(res.count);
    } catch (err) {
      setErrorMessage(err.message || "Unable to load discount coupons.");
    } finally {
      setLoading(false);
    }
  }, [fetchCoupons]);

  useEffect(() => {
    let active = true;
    fetchCoupons()
      .then((res) => {
        if (!active) return;
        setErrorMessage("");
        setCoupons(res.items);
        setTotalCount(res.count);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err.message || "Unable to load discount coupons.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchCoupons]);

  const activeCoupon = useMemo(
    () => coupons.find((c) => c.id === activeId) || null,
    [coupons, activeId]
  );

  const handleSelectCoupon = async (coupon) => {
    setIsCreating(false);
    setActiveId(coupon.id);
    setFormData({
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      duration: coupon.duration,
      durationInMonths: coupon.durationInMonths === "" ? "" : String(coupon.durationInMonths),
      applicablePlanType: coupon.applicablePlanType,
      maxRedemptions: coupon.maxRedemptions === "" ? "" : String(coupon.maxRedemptions),
      validUntil: coupon.validUntil || "",
      isActive: coupon.isActive,
    });
    try {
      const list = await couponsApi.listRedemptions(coupon.id);
      setRedemptions(list);
    } catch {
      setRedemptions([]);
    }
  };

  const handleStartCreate = () => {
    setActiveId(null);
    setIsCreating(true);
    setRedemptions([]);
    setFormData(emptyForm());
  };

  const handleCancel = () => {
    setActiveId(null);
    setIsCreating(false);
    setRedemptions([]);
    setFormData(emptyForm());
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.code.trim() || !formData.discountValue) {
      setErrorMessage("Coupon code and discount value are required.");
      return;
    }

    setSaving(true);
    setErrorMessage("");
    try {
      const payload = {
        code: formData.code.trim().toUpperCase(),
        description: formData.description.trim(),
        discount_type: formData.discountType,
        discount_value: Number(formData.discountValue),
        duration: formData.duration,
        duration_in_months:
          formData.duration === "REPEATING" && formData.durationInMonths
            ? Number(formData.durationInMonths)
            : null,
        applicable_plan_type: formData.applicablePlanType,
        max_redemptions: formData.maxRedemptions ? Number(formData.maxRedemptions) : null,
        valid_until: formData.validUntil ? `${formData.validUntil}T23:59:59Z` : null,
        is_active: formData.isActive,
      };

      let saved;
      if (isCreating) {
        saved = await couponsApi.create(payload);
        showToast(`Coupon ${saved.code} created`);
      } else if (activeCoupon) {
        saved = await couponsApi.update(activeCoupon.id, payload);
        showToast(`Coupon ${saved.code} updated`);
      }
      await loadCoupons();
      if (saved) {
        setIsCreating(false);
        setActiveId(saved.id);
      }
    } catch (err) {
      setErrorMessage(err.message || "Unable to save coupon.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!activeCoupon) return;
    setSaving(true);
    try {
      const updated = await couponsApi.toggleActive(activeCoupon.id);
      showToast(`Coupon ${updated.code} ${updated.isActive ? "activated" : "deactivated"}`);
      await loadCoupons();
      await handleSelectCoupon(updated);
    } catch (err) {
      setErrorMessage(err.message || "Unable to update coupon status.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeCoupon) return;
    setSaving(true);
    try {
      await couponsApi.remove(activeCoupon.id);
      showToast(`Coupon ${activeCoupon.code} deleted`);
      handleCancel();
      await loadCoupons();
    } catch (err) {
      setErrorMessage(err.message || "Unable to delete coupon.");
    } finally {
      setSaving(false);
    }
  };

  const isEditingOrCreating = isCreating || Boolean(activeCoupon);

  return (
    <div className="min-h-full bg-white px-2 py-3 text-[13px] text-[#555] md:px-8 md:py-6">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 rounded bg-[#151d56] px-4 py-2.5 text-sm text-white shadow-lg">
          {toastMessage}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="mb-1 text-xl font-normal text-[#999] md:text-2xl">
            Discount codes &amp; coupons
          </h1>
          <p className="text-xs text-[#666]">
            Web checkout &amp; Fleet promotional codes (Total: <strong>{totalCount}</strong>)
          </p>
        </div>

        <button
          type="button"
          onClick={handleStartCreate}
          className="inline-flex items-center gap-1.5 rounded bg-[#ff823d] px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#e56f2d] cursor-pointer"
        >
          <Plus size={14} /> CREATE NEW COUPON
        </button>
      </div>

      {errorMessage && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr] 2xl:grid-cols-[1.6fr_1fr]">
        {/* Left List */}
        <section className="flex flex-col min-w-0">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-[#666]">Scope:</span>
              <select
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value)}
                className="h-7 rounded border border-[#ccc] bg-white px-2 text-xs outline-none"
              >
                <option value="">All Scopes</option>
                <option value="ALL">All Plans</option>
                <option value="INDIVIDUAL">Individual</option>
                <option value="TEAM">Team</option>
                <option value="FLEET">Fleet</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[#666]">Search:</span>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput.trim())}
                placeholder="Code or description"
                className="h-7 w-44 rounded border border-[#ccc] bg-white px-2 text-xs outline-none"
              />
              <button
                type="button"
                onClick={() => setSearch(searchInput.trim())}
                className="h-7 rounded border border-[#ccc] bg-[#efefef] px-2.5 text-xs text-[#333] hover:bg-[#e4e4e4] cursor-pointer"
              >
                Go
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#eee]">
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="h-8 border-b border-[#eee] bg-[#f3f3f3] uppercase text-[#888]">
                  <th className="px-3 py-1 font-semibold">CODE</th>
                  <th className="px-3 py-1 font-semibold">DISCOUNT</th>
                  <th className="px-3 py-1 font-semibold">DURATION</th>
                  <th className="px-3 py-1 font-semibold">PLAN SCOPE</th>
                  <th className="px-3 py-1 font-semibold">USED</th>
                  <th className="px-3 py-1 font-semibold">STATUS</th>
                  <th className="w-14 px-2 py-1 text-center font-semibold">EDIT</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#888]">
                      Loading coupons...
                    </td>
                  </tr>
                ) : coupons.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#888]">
                      No discount codes found. Click &quot;CREATE NEW COUPON&quot; to add one.
                    </td>
                  </tr>
                ) : (
                  coupons.map((coupon) => {
                    const isSelected = activeId === coupon.id && !isCreating;
                    return (
                      <tr
                        key={coupon.id}
                        onClick={() => handleSelectCoupon(coupon)}
                        className={`h-9 border-b border-[#f0f0f0] cursor-pointer transition-colors ${
                          isSelected ? "bg-[#fff3eb]" : "even:bg-[#f9f9f9] hover:bg-[#f5f5f5]"
                        }`}
                      >
                        <td className="px-3 py-1 font-bold text-[#151d56]">{coupon.code}</td>
                        <td className="px-3 py-1 text-[#444]">{coupon.discountAmountLabel}</td>
                        <td className="px-3 py-1 text-[#666]">{coupon.discountPeriodLabel}</td>
                        <td className="px-3 py-1 text-[#666]">{coupon.applicablePlanType}</td>
                        <td className="px-3 py-1 text-[#666]">
                          {coupon.timesRedeemed}
                          {coupon.maxRedemptions ? ` / ${coupon.maxRedemptions}` : ""}
                        </td>
                        <td className="px-3 py-1">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${
                              coupon.isActive
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-200 text-gray-700"
                            }`}
                          >
                            {coupon.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-2 py-1 text-center">
                          <Pencil size={14} className="inline text-[#777] hover:text-[#ff823d]" />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Redemption log for active coupon */}
          {activeCoupon && (
            <div className="mt-5 border border-[#eee] bg-[#fafafa] p-3">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#555]">
                Redemption History ({activeCoupon.code})
              </h3>
              {redemptions.length === 0 ? (
                <p className="text-xs text-[#888]">No web redemptions recorded for this code yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#e0e0e0] text-[#777]">
                        <th className="py-1 pr-3">Email</th>
                        <th className="py-1 pr-3">Plan</th>
                        <th className="py-1 pr-3">Discount</th>
                        <th className="py-1 pr-3">Final</th>
                        <th className="py-1">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {redemptions.map((r) => (
                        <tr key={r.id} className="border-b border-[#eee] last:border-b-0">
                          <td className="py-1.5 pr-3 text-[#333]">{r.user_email}</td>
                          <td className="py-1.5 pr-3 text-[#666]">{r.plan_name || "-"}</td>
                          <td className="py-1.5 pr-3 text-green-700">-${r.discount_amount}</td>
                          <td className="py-1.5 pr-3 font-semibold">${r.final_price}</td>
                          <td className="py-1.5 text-[#555]">{r.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Detail / Create Form */}
        <section className="flex flex-col min-w-0">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#999]">
            COUPON INFO
          </div>

          <div className="flex-1 border border-[#ccc] bg-white p-4 min-h-[380px] text-xs">
            {isEditingOrCreating ? (
              <form id="couponInfoForm" onSubmit={handleSave} className="space-y-3 text-[#555]">
                <div className="flex items-center justify-between border-b border-[#eee] pb-2">
                  <h2 className="text-sm font-bold text-[#222]">
                    {isCreating ? "Create New Discount Code" : `Edit ${activeCoupon.code}`}
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, code: generateRandomCode() }))
                    }
                    className="text-[11px] font-medium text-[#0066cc] underline hover:text-[#004999] cursor-pointer"
                  >
                    Generate code
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-32 font-bold text-[#333]">Coupon Code:</label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value.toUpperCase() })
                    }
                    placeholder="e.g. SAVE20"
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs font-semibold uppercase text-[#222] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-32 font-bold text-[#333]">Description:</label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Partner or seasonal campaign note"
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-32 font-bold text-[#333]">Discount Type:</label>
                  <select
                    value={formData.discountType}
                    onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                    className="h-7 flex-1 rounded-sm border border-[#ccc] bg-white px-2 text-xs outline-none focus:border-[#ff823d]"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED_AMOUNT">Fixed Amount ($ USD)</option>
                  </select>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-32 font-bold text-[#333]">
                    {formData.discountType === "PERCENTAGE" ? "Percent Off:" : "Amount Off ($):"}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={formData.discountValue}
                    onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                    placeholder={formData.discountType === "PERCENTAGE" ? "20" : "25.00"}
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-32 font-bold text-[#333]">Discount Period:</label>
                  <select
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="h-7 flex-1 rounded-sm border border-[#ccc] bg-white px-2 text-xs outline-none focus:border-[#ff823d]"
                  >
                    <option value="ONCE">Once (First billing cycle)</option>
                    <option value="REPEATING">Multiple months</option>
                    <option value="FOREVER">Forever</option>
                  </select>
                </div>

                {formData.duration === "REPEATING" && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                    <label className="w-32 font-bold text-[#333]">Months Duration:</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={formData.durationInMonths}
                      onChange={(e) =>
                        setFormData({ ...formData, durationInMonths: e.target.value })
                      }
                      placeholder="e.g. 3"
                      className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                    />
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-32 font-bold text-[#333]">Eligible Plans:</label>
                  <select
                    value={formData.applicablePlanType}
                    onChange={(e) =>
                      setFormData({ ...formData, applicablePlanType: e.target.value })
                    }
                    className="h-7 flex-1 rounded-sm border border-[#ccc] bg-white px-2 text-xs outline-none focus:border-[#ff823d]"
                  >
                    <option value="ALL">All Web Plans</option>
                    <option value="INDIVIDUAL">Individual Plans Only</option>
                    <option value="TEAM">Team Plans Only</option>
                    <option value="FLEET">Fleet Plans Only</option>
                  </select>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-32 font-bold text-[#333]">Max Uses:</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.maxRedemptions}
                    onChange={(e) =>
                      setFormData({ ...formData, maxRedemptions: e.target.value })
                    }
                    placeholder="Leave blank for unlimited"
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-32 font-bold text-[#333]">Expires On:</label>
                  <input
                    type="date"
                    value={formData.validUntil}
                    onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    id="couponIsActive"
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="accent-[#ff823d]"
                  />
                  <label htmlFor="couponIsActive" className="font-bold text-[#333]">
                    Coupon is active for web checkout
                  </label>
                </div>

                {activeCoupon && (
                  <div className="rounded border border-[#eee] bg-[#fafafa] p-2 text-[11px] text-[#666]">
                    <p>
                      <strong>Times redeemed:</strong> {activeCoupon.timesRedeemed}
                    </p>
                    <p>
                      <strong>Web Checkout Link:</strong>{" "}
                      <span className="select-all text-[#151d56]">
                        https://team.getrightroute.app/checkout?code={activeCoupon.code}
                      </span>
                    </p>
                  </div>
                )}
              </form>
            ) : (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center text-[#888]">
                <Ticket size={28} className="mb-2 text-[#ccc]" />
                <p className="text-sm">Select a coupon to edit/view details or create a new code.</p>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-lg border border-[#e7e7e7] bg-[#fafafa] p-2.5">
            <button
              type="submit"
              form="couponInfoForm"
              disabled={!isEditingOrCreating || saving}
              className="rounded bg-[#ff823d] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#e56f2d] disabled:opacity-50 cursor-pointer"
            >
              {saving ? "SAVING..." : "SAVE"}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={!isEditingOrCreating || saving}
              className="rounded bg-[#151d56] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0e143d] disabled:opacity-50 cursor-pointer"
            >
              CANCEL
            </button>
            {activeCoupon && !isCreating && (
              <>
                <button
                  type="button"
                  onClick={handleToggleActive}
                  disabled={saving}
                  className="rounded bg-[#151d56] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0e143d] cursor-pointer"
                >
                  {activeCoupon.isActive ? "DEACTIVATE" : "ACTIVATE"}
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={saving}
                  className="ml-auto rounded bg-[#cc0000] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#a60000] cursor-pointer"
                >
                  DELETE
                </button>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Coupons;

