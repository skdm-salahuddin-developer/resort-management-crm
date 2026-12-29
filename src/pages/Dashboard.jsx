import React, { useCallback, useEffect, useRef, useState } from "react";
import Count from "../components/Dashboard/Count";
import AvailabilityCalendarCard from "../components/Dashboard/AvailabilityCalendarCard";
import RevenueChartCard from "../components/Dashboard/RevenueChartCard";
import UpcomingStayCard from "../components/Dashboard/UpcomingStayCard";
import RecentBookingsCard from "../components/Dashboard/RecentBookingsCard";
import CategoryDonutCard from "../components/Dashboard/CategoryDonutCard";
import { get } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";
import { useDrawerContext } from "../context/DrawerControlContext";

function getCurrentMonthString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function Dashboard() {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const { drawerData } = useDrawerContext();

  const [month, setMonth] = useState(getCurrentMonthString);
  const [range, setRange] = useState("6m");
  const [loading, setLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);

  const accountId = profile?.account_id || profile?.account?.id || "";

  const fetchDashboard = useCallback(async () => {
    if (!access_token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({ month, range });
      if (accountId) params.set("account_id", String(accountId));
      const resp = await get(`/vendor-dashboard?${params.toString()}`, {
        Authorization: "Bearer " + access_token,
      });
      if (resp?.status) {
        setDashboardData(resp);
      }
    } catch (error) {
      console.error("Failed to fetch vendor dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, [access_token, accountId, month, range]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const wasDrawerOpenRef = useRef(false);

  useEffect(() => {
    const isOpenNow = Boolean(drawerData?.isOpen);
    if (wasDrawerOpenRef.current && !isOpenNow) {
      fetchDashboard();
    }
    wasDrawerOpenRef.current = isOpenNow;
  }, [drawerData?.isOpen, fetchDashboard]);

  return (
    <div className="cnr-vendor-dash">
      {/* Row 1: 4 Compact Real-Time KPI Cards */}
      <div className="mb-2">
        <Count kpis={dashboardData?.kpis} loading={loading && !dashboardData} />
      </div>

      {/* Row 2: Availability Calendar + Revenue Overview + Upcoming Stay */}
      <div className="row g-2 mb-2">
        <div className="col-12 col-lg-4">
          <AvailabilityCalendarCard
            calendar={dashboardData?.calendar}
            loading={loading && !dashboardData}
            onChangeMonth={setMonth}
          />
        </div>
        <div className="col-12 col-lg-5">
          <RevenueChartCard
            revenueChart={dashboardData?.revenue_chart}
            kpis={dashboardData?.kpis}
            range={range}
            onChangeRange={setRange}
          />
        </div>
        <div className="col-12 col-lg-3">
          <UpcomingStayCard
            booking={dashboardData?.upcoming_booking}
            onRefresh={fetchDashboard}
          />
        </div>
      </div>

      {/* Row 3: Recent Bookings + Bookings by Category */}
      <div className="row g-2">
        <div className="col-12 col-lg-7">
          <RecentBookingsCard bookings={dashboardData?.recent_bookings || []} />
        </div>
        <div className="col-12 col-lg-5">
          <CategoryDonutCard categories={dashboardData?.category_breakdown || []} />
        </div>
      </div>
    </div>
  );
}
