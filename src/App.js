import "./App.css";
import {
  BrowserRouter,
  Route,
  Navigate,
  Routes,
} from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import LayoutProvider from "./context/LayoutContext";
// import MenuList from "./pages/menu/MenuList";
import CategorieList from "./pages/Menu/CategorieList";
import RoomCategories from "./pages/RoomCategories";
import Villas from "./pages/Villas";
import EventSpaces from "./pages/EventSpaces";
import EnquiriesHub from "./pages/EnquiriesHub";
import Menu from "./pages/Menu/menu";
import Discounts from "./pages/Discounts";
import FoodList from "./pages/Menu/FoodList";
import Booking from "./pages/Booking";
import Login from "./pages/Login";
import "./css/login.css";
import Branches from "./pages/Branches";
import { useSelector } from "react-redux";
import Accounts from "./pages/Accounts";
import Profile from "./pages/Profile";
import UpdateFood from "./components/Forms/FoodForm/UpdateFood";
import AddFood from "./components/Forms/FoodForm/AddFood";
import Users from "./pages/Users";
import ForgotPassword from "./pages/ForgotPassword";
import AccountList from "./pages/Admin/AccountList";
import { getAccessProfile, getProfile, getToken } from "./services/Authentication";
import { getVendorMenuFlags, resolveVendorCategory } from "./utils/vendorAccess";
import AccountFeatures from "./pages/Admin/AccountFeatures";
import brandLogo from "./assets/logo-removebg-preview.png";
import Locations from "./pages/Admin/Locations";
import Enquiries from "./pages/Admin/Enquiries";
import PropertyShowcase from "./pages/PropertyShowcase";
import Reviews from "./pages/Reviews";
import RoomEditor from "./pages/RoomEditor";
import EarningsPayments from "./pages/EarningsPayments";
import Notifications from "./pages/Notifications";
import HelpSupport from "./pages/HelpSupport";


function App() {
  const reduxToken = useSelector((state) => state.auth.token);
  const { access_token } = getToken();
  const token = reduxToken || access_token || null;
  const { profile } = getProfile();
  const { access_profile } = getAccessProfile();
  const isSuperAdmin = !access_profile && profile?.role === "SuperAdmin";
  const vendorFlags = getVendorMenuFlags(resolveVendorCategory(profile));

  const guardRoute = (allowed, fallbackPath, element) =>
    isSuperAdmin || allowed ? element : <Navigate to={fallbackPath} replace />;

  return (
    <BrowserRouter>
      <img className="brandLogo" src={brandLogo} />
      <Routes>
        <Route
          element={token ? <LayoutProvider /> : <Navigate to="/login" replace />}
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/categories" element={<CategorieList />} />
          <Route path="/foods" element={<FoodList />} />
          <Route
            path="/rooms"
            element={guardRoute(
              vendorFlags.showRooms,
              vendorFlags.isVillaOnly ? "/villas" : "/event-spaces",
              <RoomCategories key="rooms" singleProperty unitFilter="rooms" />
            )}
          />
          <Route
            path="/villas"
            element={guardRoute(
              vendorFlags.showVillas,
              vendorFlags.showRooms ? "/rooms" : "/event-spaces",
              <Villas />
            )}
          />
          <Route
            path="/event-spaces"
            element={guardRoute(
              vendorFlags.showEvents,
              vendorFlags.isVillaOnly ? "/villas" : "/rooms",
              <EventSpaces key="events" singleProperty spaceGroup="events" />
            )}
          />
          <Route
            path="/business-spaces"
            element={guardRoute(
              vendorFlags.showBusiness,
              vendorFlags.isVillaOnly ? "/villas" : "/rooms",
              <EventSpaces key="business" singleProperty spaceGroup="business" />
            )}
          />
          <Route path="/room-categories" element={<Navigate to="/rooms" replace />} />
          <Route path="/event-enquiries" element={<Navigate to="/enquiry?tab=events" replace />} />
          <Route path="/rooms/new" element={<RoomEditor />} />
          <Route path="/rooms/edit/:id" element={<RoomEditor />} />
          <Route path="/discount-list" element={<Discounts />} />
          <Route path="/bookings" element={<Booking />} />
          <Route path="/branches" element={<Branches />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/property-studio" element={<PropertyShowcase />} />
          <Route path="/property-studio/:section" element={<PropertyShowcase />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/payments" element={<EarningsPayments />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/support" element={<HelpSupport />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/users" element={<Users />} />
          <Route path="/enquiry" element={<EnquiriesHub />} />
          <Route path="/accounts-list" element={<AccountList />} />
          <Route path="/locations" element={<Locations />} />
          <Route path="/enquiries" element={<Enquiries />} />
          <Route path="/accounts-features" element={<AccountFeatures />} />
        </Route>

        <Route
          path="/add-food"
          element={
            token ? <AddFood /> : <Navigate to={window.location.pathname} />
          }
        />
        <Route
          path="/update-food/:slug"
          element={token ? <UpdateFood /> : <Navigate to="/login" />}
        />

        {/* ============= Non Heander and Fodter ========== */}
        <Route path="/menu" element={<Menu />} />
        <Route
          path="/login"
          element={
            !token ? (
              <Login />
            ) : (
              <Navigate
                to={profile?.role === "SuperAdmin" ? "/accounts-list" : "/"}
              />
            )
          }
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
