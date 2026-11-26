import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router";
import { subscribersApi } from "../../../api/subscribersApi";
import { generateStrongPassword as buildStrongPassword } from "../../../utils/password";

const emptyFleetForm = () => ({
  fullName: "",
  company: "",
  email: "",
  phone: "",
  password: "",
  signUpDate: new Date().toISOString().slice(0, 10),
  nextPaymentDate: "",
  driverAllowance: "100",
  price: "",
  billingType: "MONTHLY",
  discountPeriod: "0",
  discountAmount: "0",
  state: "",
  platform: "Stripe",
  notes: "",
  status: "ACTIVE",
});

const FleetUser = () => {
  const navigate = useNavigate();
  const [fleets, setFleets] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalDriversCount, setTotalDriversCount] = useState(0);
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeFleetId, setActiveFleetId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [appliedFromDate, setAppliedFromDate] = useState("");
  const [appliedToDate, setAppliedToDate] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [editFormData, setEditFormData] = useState(emptyFleetForm);
  const [lastPasswordsById, setLastPasswordsById] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const PAGE_SIZE = 20;

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  const fetchFleets = useCallback(
    () =>
      subscribersApi.listFleets({
        search,
        fromDate: appliedFromDate,
        toDate: appliedToDate,
      }),
    [search, appliedFromDate, appliedToDate]
  );

  const loadFleets = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const res = await fetchFleets();
      setFleets(res.items);
      setTotalCount(res.count);
      setTotalDriversCount(res.totalDrivers);
    } catch (err) {
      setErrorMessage(err.message || "Unable to load fleet accounts.");
    } finally {
      setLoading(false);
    }
  }, [fetchFleets]);

  useEffect(() => {
    let active = true;
    fetchFleets()
      .then((res) => {
        if (!active) return;
        setErrorMessage("");
        setFleets(res.items);
        setTotalCount(res.count);
        setTotalDriversCount(res.totalDrivers);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err.message || "Unable to load fleet accounts.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchFleets]);

  const activeFleet = useMemo(
    () => fleets.find((t) => t.id === activeFleetId) || null,
    [fleets, activeFleetId]
  );

  const paginatedFleets = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return fleets.slice(start, start + PAGE_SIZE);
  }, [fleets, currentPage]);

  const totalPages = Math.max(1, Math.ceil(fleets.length / PAGE_SIZE));

  const generateStrongPassword = () => {
    const generated = buildStrongPassword(14);
    setEditFormData((prev) => ({ ...prev, password: generated }));
    setShowPassword(true);
    showToast("Strong password generated");
  };

  const handleStartCreateAccount = () => {
    setIsCreating(true);
    setActiveFleetId(null);
    setSelectedIds([]);
    setEditFormData(emptyFleetForm());
    setShowPassword(true);
    setErrorMessage("");
  };

  const handleSelectFleet = (fleet) => {
    setIsCreating(false);
    setActiveFleetId(fleet.id);
    setEditFormData({
      fullName: fleet.name || "",
      company: fleet.company || "",
      email: fleet.email || "",
      phone: fleet.phone || "",
      password: "",
      signUpDate: fleet.signUpDateInput || "",
      nextPaymentDate: fleet.nextPaymentInput || "",
      driverAllowance: String(fleet.driverAllowance ?? 100),
      price: fleet.price || "0.00",
      billingType: fleet.billingType || "MONTHLY",
      discountPeriod: fleet.discountPeriod || "0",
      discountAmount: fleet.discountAmount || "0",
      state: fleet.state || "",
      platform: fleet.platform || "Stripe",
      notes: fleet.notes || "",
      status: fleet.status || "ACTIVE",
    });
    setShowPassword(false);
    if (!selectedIds.includes(fleet.id)) {
      setSelectedIds([fleet.id]);
    }
  };

  const isAllVisibleSelected =
    paginatedFleets.length > 0 &&
    paginatedFleets.every((t) => selectedIds.includes(t.id));

  const handleToggleSelectAll = (checked) => {
    if (checked) {
      const visibleIds = paginatedFleets.map((t) => t.id);
      setSelectedIds(Array.from(new Set([...selectedIds, ...visibleIds])));
    } else {
      const visibleSet = new Set(paginatedFleets.map((t) => t.id));
      setSelectedIds(selectedIds.filter((id) => !visibleSet.has(id)));
    }
  };

  const handleToggleSelectRow = (id, event) => {
    event.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyDateRange = () => {
    setAppliedFromDate(fromDate);
    setAppliedToDate(toDate);
    setCurrentPage(1);
    showToast("Date filter applied");
  };

  const handleDelete = async () => {
    if (selectedIds.length === 0) {
      showToast("No fleets selected to delete");
      return;
    }
    setIsSaving(true);
    setErrorMessage("");
    try {
      await Promise.all(selectedIds.map((id) => subscribersApi.deleteFleet(id)));
      if (selectedIds.includes(activeFleetId)) {
        setActiveFleetId(null);
        setIsCreating(false);
        setEditFormData(emptyFleetForm());
      }
      setSelectedIds([]);
      showToast("Selected fleets deleted successfully");
      await loadFleets();
    } catch (err) {
      setErrorMessage(err.message || "Unable to delete selected fleets.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownload = () => {
    const headers = [
      "Name",
      "Company",
      "Email",
      "Phone",
      "Date Subscribed",
      "Next Payment",
      "Driver Allowance",
      "Active Drivers",
      "Status",
      "Price",
      "Billing",
      "Discount Period",
      "Discount Amount",
      "State",
      "Platform",
      "Locked",
    ];
    const rows = fleets.map((t) => [
      `"${t.name}"`,
      `"${t.company}"`,
      `"${t.email}"`,
      `"${t.phone}"`,
      `"${t.dateSubscr}"`,
      `"${t.nextPayment}"`,
      `"${t.driverAllowance}"`,
      `"${t.activeDrivers}"`,
      `"${t.status}"`,
      `"${t.priceFormatted}"`,
      `"${t.billingType}"`,
      `"${t.discountPeriod}"`,
      `"${t.discountAmount}"`,
      `"${t.state}"`,
      `"${t.platform}"`,
      `"${t.locked}"`,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "fleets_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Fleet list downloaded as CSV");
  };

  const handleReset = () => {
    setFromDate("");
    setToDate("");
    setAppliedFromDate("");
    setAppliedToDate("");
    setSearchInput("");
    setSearch("");
    setSelectedIds([]);
    setActiveFleetId(null);
    setIsCreating(false);
    setEditFormData(emptyFleetForm());
    setCurrentPage(1);
    showToast("Filters and selection reset");
  };

  const handleLock = async () => {
    if (selectedIds.length === 0) {
      showToast("No fleets selected to lock");
      return;
    }
    setIsSaving(true);
    try {
      await Promise.all(selectedIds.map((id) => subscribersApi.lockFleet(id)));
      showToast("Selected fleets locked");
      await loadFleets();
    } catch (err) {
      setErrorMessage(err.message || "Unable to lock selected fleets.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnlock = async () => {
    if (selectedIds.length === 0) {
      showToast("No fleets selected to unlock");
      return;
    }
    setIsSaving(true);
    try {
      await Promise.all(selectedIds.map((id) => subscribersApi.unlockFleet(id)));
      showToast("Selected fleets unlocked");
      await loadFleets();
    } catch (err) {
      setErrorMessage(err.message || "Unable to unlock selected fleets.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveFleetInfo = async (e) => {
    e.preventDefault();
    if (!isCreating && !activeFleet) {
      showToast("Click CREATE NEW ACCOUNT or select a fleet first");
      return;
    }

    setIsSaving(true);
    setErrorMessage("");
    try {
      const cleanPrice = String(editFormData.price || "0").replace(/[$,\s/a-zA-Z]/g, "");
      const payload = {
        full_name: editFormData.fullName.trim(),
        company_name: editFormData.company.trim(),
        email: editFormData.email.trim(),
        phone: editFormData.phone.trim(),
        sign_up_date: editFormData.signUpDate || undefined,
        next_payment_date: editFormData.nextPaymentDate || null,
        driver_allowance: Number(editFormData.driverAllowance || 100),
        price: cleanPrice ? Number(cleanPrice) : 0,
        billing_type: editFormData.billingType || "MONTHLY",
        discount_period: editFormData.discountPeriod || "0",
        discount_amount: editFormData.discountAmount || "0",
        state: editFormData.state.trim(),
        platform: editFormData.platform.trim() || "Stripe",
        notes: editFormData.notes,
        status: editFormData.status || "ACTIVE",
      };
      if (editFormData.password) {
        payload.password = editFormData.password;
      }

      let saved;
      if (isCreating) {
        saved = await subscribersApi.createFleet(payload);
        showToast("New fleet account created");
      } else {
        saved = await subscribersApi.updateFleet(activeFleet.id, payload);
        showToast("Fleet information saved");
      }

      if (editFormData.password && saved?.id) {
        setLastPasswordsById((prev) => ({
          ...prev,
          [saved.id]: editFormData.password,
        }));
      }

      await loadFleets();
      setIsCreating(false);
      setActiveFleetId(saved.id);
      setSelectedIds([saved.id]);
      setEditFormData((prev) => ({ ...prev, password: "" }));
    } catch (err) {
      setErrorMessage(err.message || "Unable to save fleet account.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelFleetInfo = () => {
    setActiveFleetId(null);
    setIsCreating(false);
    setEditFormData(emptyFleetForm());
    setShowPassword(false);
    setErrorMessage("");
  };

  const handleSendWelcomeEmail = async () => {
    if (!activeFleet) {
      showToast("Save or select a fleet account before sending email");
      return;
    }
    setIsSendingEmail(true);
    setErrorMessage("");
    try {
      const pwToInclude = editFormData.password || lastPasswordsById[activeFleet.id] || "";
      const res = await subscribersApi.sendFleetWelcomeEmail(activeFleet.id, pwToInclude);
      showToast(res.message);
      await loadFleets();
    } catch (err) {
      setErrorMessage(err.message || "Unable to send fleet welcome email.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleSyncStripe = async () => {
    if (!activeFleet) return;
    setIsSaving(true);
    try {
      const res = await subscribersApi.syncFleetStripe(activeFleet.id);
      showToast(res.message);
      await loadFleets();
    } catch (err) {
      setErrorMessage(err.message || "Stripe sync failed.");
    } finally {
      setIsSaving(false);
    }
  };

  const showForm = isCreating || Boolean(activeFleet);

  return (
    <div className="min-h-full bg-white px-2 py-3 text-[13px] text-[#555] md:px-8 md:py-6">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 rounded bg-[#151d56] px-4 py-2.5 text-sm text-white shadow-lg transition-all">
          {toastMessage}
        </div>
      )}

      {/* Header Info & CREATE NEW ACCOUNT */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="mb-2 text-xl font-normal text-[#999] md:text-2xl">Manage fleets</h1>
          <div className="space-y-0.5 font-bold text-[#222]">
            <p>Total: {totalCount}</p>
            <p>Total drivers: {totalDriversCount}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartCreateAccount}
          className="rounded bg-[#ff823d] px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#e56f2d] cursor-pointer"
        >
          CREATE NEW ACCOUNT
        </button>
      </div>

      {errorMessage && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMessage}
        </div>
      )}

      {/* Main Grid: Left Table & Right Side Panel */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr] 2xl:grid-cols-[1.6fr_1fr]">
        {/* Left Column */}
        <section className="flex flex-col min-w-0">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[#666]">Date Range:</span>
              <span className="ml-1 text-[#666]">From</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-6 w-28 rounded border border-[#ccc] bg-white px-1.5 text-xs outline-none"
              />
              <span className="text-[#666]">To</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-6 w-28 rounded border border-[#ccc] bg-white px-1.5 text-xs outline-none"
              />
              <button
                type="button"
                onClick={handleApplyDateRange}
                className="h-6 rounded border border-[#ccc] bg-[#efefef] px-2.5 text-xs text-[#333] hover:bg-[#e4e4e4] cursor-pointer"
              >
                Go
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[#666]">Search:</span>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setSearch(searchInput.trim());
                    setCurrentPage(1);
                  }
                }}
                className="h-6 w-32 rounded border border-[#ccc] bg-white px-2 text-xs outline-none md:w-44"
              />
              <button
                type="button"
                onClick={() => {
                  setSearch(searchInput.trim());
                  setCurrentPage(1);
                }}
                className="h-6 rounded border border-[#ccc] bg-[#efefef] px-2.5 text-xs text-[#333] hover:bg-[#e4e4e4] cursor-pointer"
              >
                Go
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#eee]">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="h-8 border-b border-[#eee] bg-[#f3f3f3] uppercase text-[#888]">
                  <th className="w-8 px-2 text-center">
                    <input
                      type="checkbox"
                      checked={isAllVisibleSelected}
                      onChange={(e) => handleToggleSelectAll(e.target.checked)}
                      className="cursor-pointer accent-[#ff823d]"
                      aria-label="Select all fleets"
                    />
                  </th>
                  <th className="px-3 py-1 font-semibold tracking-wider">NAME</th>
                  <th className="px-3 py-1 font-semibold tracking-wider">EMAIL</th>
                  <th className="px-3 py-1 font-semibold tracking-wider">DATE SUBSCR</th>
                  <th className="w-16 px-2 py-1 text-center font-semibold tracking-wider">EDIT/VIEW</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#888]">
                      Loading fleet accounts...
                    </td>
                  </tr>
                ) : paginatedFleets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#888]">
                      No fleet accounts found. Click CREATE NEW ACCOUNT to add one.
                    </td>
                  </tr>
                ) : (
                  paginatedFleets.map((fleet) => {
                    const isSelected = selectedIds.includes(fleet.id);
                    const isActive = activeFleetId === fleet.id && !isCreating;
                    return (
                      <tr
                        key={fleet.id}
                        onClick={() => handleSelectFleet(fleet)}
                        className={`h-8 border-b border-[#f0f0f0] cursor-pointer transition-colors ${
                          isActive
                            ? "bg-[#fff3eb]"
                            : isSelected
                            ? "bg-[#fef8f4]"
                            : "even:bg-[#f9f9f9] hover:bg-[#f5f5f5]"
                        }`}
                      >
                        <td className="px-2 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => handleToggleSelectRow(fleet.id, e)}
                            className="cursor-pointer accent-[#ff823d]"
                            aria-label={`Select ${fleet.name}`}
                          />
                        </td>
                        <td className="px-3 py-1 font-normal text-[#444] whitespace-nowrap">
                          {fleet.name}
                          {fleet.locked === "Yes" && (
                            <span className="ml-1.5 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                              Locked
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-1 text-[#666] whitespace-nowrap">{fleet.email}</td>
                        <td className="px-3 py-1 text-[#666] whitespace-nowrap">{fleet.dateSubscr}</td>
                        <td className="px-2 py-1 text-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => handleSelectFleet(fleet)}
                            className="inline-flex items-center justify-center p-0.5 text-[#777] hover:text-[#ff823d] cursor-pointer"
                            aria-label={`Edit ${fleet.name}`}
                          >
                            <Pencil size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between border-b border-[#eee] py-2 text-xs text-[#777]">
            <span>{selectedIds.length} of {totalCount} selected</span>
            <span>
              {fleets.length === 0 ? "0" : `${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, fleets.length)}`} of {totalCount} users
            </span>
            <div className="flex items-center gap-1.5 underline">
              <button
                type="button"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                className="hover:text-black cursor-pointer"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`px-0.5 cursor-pointer ${currentPage === page ? "font-bold text-black" : ""}`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                className="hover:text-black cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-lg border border-[#e7e7e7] bg-[#fafafa] p-2.5">
            <button
              type="button"
              onClick={handleDelete}
              disabled={isSaving}
              className="rounded bg-[#ff823d] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#e56f2d] cursor-pointer disabled:opacity-50"
            >
              DELETE
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="rounded bg-[#151d56] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0e143d] cursor-pointer"
            >
              DOWNLOAD
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded bg-[#151d56] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0e143d] cursor-pointer"
            >
              RESET
            </button>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={handleLock}
                disabled={isSaving}
                className="rounded bg-[#cc0000] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#a60000] cursor-pointer disabled:opacity-50"
              >
                LOCK
              </button>
              <button
                type="button"
                onClick={handleUnlock}
                disabled={isSaving}
                className="rounded bg-[#cc0000] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#a60000] cursor-pointer disabled:opacity-50"
              >
                UNLOCK
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: FLEET INFO Panel */}
        <section className="flex flex-col min-w-0">
          <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#999]">
            <span>FLEET INFO</span>
            {activeFleet && !isCreating && (
              <button
                type="button"
                onClick={handleSyncStripe}
                className="text-[10px] font-semibold text-[#151d56] underline cursor-pointer"
              >
                Stripe: {activeFleet.stripeSyncStatus}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto border border-[#ccc] bg-white p-3.5 min-h-[380px] max-h-[610px] text-xs space-y-2.5">
            {showForm ? (
              <form onSubmit={handleSaveFleetInfo} id="fleetInfoForm" className="space-y-2 text-[#555]">
                <div>
                  <input
                    type="text"
                    required
                    value={editFormData.fullName}
                    onChange={(e) => setEditFormData({ ...editFormData, fullName: e.target.value })}
                    placeholder="Enter First/Last Name"
                    className="h-7 w-full rounded-sm border border-[#ccc] px-2 text-xs font-semibold text-[#222] outline-none focus:border-[#ff823d] placeholder:font-normal placeholder:text-[#aaa]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">Company:</label>
                  <input
                    type="text"
                    value={editFormData.company}
                    onChange={(e) => setEditFormData({ ...editFormData, company: e.target.value })}
                    placeholder="Leave blank if not available"
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d] placeholder:text-[#aaa]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">Email:</label>
                  <input
                    type="email"
                    required
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">Phone:</label>
                  <input
                    type="text"
                    value={editFormData.phone}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                    placeholder="Contact phone number if available"
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d] placeholder:text-[#aaa]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                    <label className="w-28 font-bold text-[#333]">Password:</label>
                    <div className="relative flex-1">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={editFormData.password}
                        onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
                        placeholder={isCreating ? "Generate or enter password" : "Leave blank to keep current"}
                        className="h-7 w-full rounded-sm border border-[#ccc] px-2 pr-7 text-xs text-[#444] outline-none focus:border-[#ff823d] placeholder:text-[#aaa]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 cursor-pointer"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-end sm:pl-28">
                    <button
                      type="button"
                      onClick={generateStrongPassword}
                      className="text-[11px] font-medium text-[#0066cc] underline hover:text-[#004999] cursor-pointer"
                    >
                      Generate strong password
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">Sign-up date:</label>
                  <input
                    type="date"
                    value={editFormData.signUpDate}
                    onChange={(e) => setEditFormData({ ...editFormData, signUpDate: e.target.value })}
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">Next payment:</label>
                  <input
                    type="date"
                    value={editFormData.nextPaymentDate}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, nextPaymentDate: e.target.value })
                    }
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">Driver allowance:</label>
                  <input
                    type="number"
                    min="1"
                    value={editFormData.driverAllowance}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, driverAllowance: e.target.value })
                    }
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">Price ($ USD):</label>
                  <div className="flex flex-1 gap-1.5">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={editFormData.price}
                      onChange={(e) => setEditFormData({ ...editFormData, price: e.target.value })}
                      placeholder="1850.00"
                      className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                    />
                    <select
                      value={editFormData.billingType}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, billingType: e.target.value })
                      }
                      className="h-7 rounded-sm border border-[#ccc] bg-white px-1.5 text-xs outline-none focus:border-[#ff823d]"
                    >
                      <option value="MONTHLY">Monthly</option>
                      <option value="YEARLY">Yearly</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">Discount period:</label>
                  <input
                    type="text"
                    value={editFormData.discountPeriod}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, discountPeriod: e.target.value })
                    }
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">Discount amount:</label>
                  <input
                    type="text"
                    value={editFormData.discountAmount}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, discountAmount: e.target.value })
                    }
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">State:</label>
                  <input
                    type="text"
                    value={editFormData.state}
                    onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })}
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <label className="w-28 font-bold text-[#333]">Platform:</label>
                  <input
                    type="text"
                    value={editFormData.platform}
                    onChange={(e) => setEditFormData({ ...editFormData, platform: e.target.value })}
                    className="h-7 flex-1 rounded-sm border border-[#ccc] px-2 text-xs text-[#444] outline-none focus:border-[#ff823d]"
                  />
                </div>

                <div className="pt-1">
                  <label className="mb-1 block font-bold text-[#333]">Notes:</label>
                  <textarea
                    rows={4}
                    value={editFormData.notes}
                    onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                    placeholder="Notes about this fleet account..."
                    className="w-full resize-y rounded-sm border border-[#ccc] p-2 text-xs text-[#444] outline-none focus:border-[#ff823d] placeholder:text-[#aaa]"
                  />
                </div>
              </form>
            ) : (
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center text-[#888]">
                <p className="text-sm">Select a fleet account to edit/view details, or click CREATE NEW ACCOUNT.</p>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-[#e7e7e7] bg-[#fafafa] p-2.5">
            <button
              type="submit"
              form="fleetInfoForm"
              disabled={!showForm || isSaving}
              className="rounded bg-[#ff823d] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#e56f2d] disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? "SAVING..." : "SAVE"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!activeFleet) return;
                navigate(`/dashboard/team-manager/${encodeURIComponent(activeFleet.email)}`);
              }}
              disabled={!activeFleet || isCreating}
              className="rounded bg-[#151d56] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0e143d] disabled:opacity-50 cursor-pointer"
            >
              DASHBOARD
            </button>
            <button
              type="button"
              onClick={handleCancelFleetInfo}
              disabled={!showForm || isSaving}
              className="rounded bg-[#151d56] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0e143d] disabled:opacity-50 cursor-pointer"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={handleSendWelcomeEmail}
              disabled={!activeFleet || isCreating || isSendingEmail}
              className="ml-auto rounded bg-[#ff823d] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#e56f2d] disabled:opacity-50 cursor-pointer"
            >
              {isSendingEmail ? "SENDING..." : "SEND EMAIL"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default FleetUser;
