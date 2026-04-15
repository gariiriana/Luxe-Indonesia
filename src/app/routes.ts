import { createBrowserRouter } from "react-router";
import { RootProvider } from "./components/layout/RootProvider";
import { Layout } from "./components/layout/Layout";
import { HomePage } from "./pages/HomePage";
import { SearchPage } from "./pages/SearchPage";
import { TourDetailPage } from "./pages/TourDetailPage";
import { CartPage } from "./pages/CartPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { BookingsPage } from "./pages/BookingsPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { VendorDashboard } from "./pages/VendorDashboard";
import { VendorPendingPage } from "./pages/VendorPendingPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { PromoDetailPage } from "./pages/PromoDetailPage";
import { UserProfilePage } from "./pages/UserProfilePage";
import { EditProfilePage } from "./pages/EditProfilePage";
import { WishlistPage } from "./pages/WishlistPage";
import { MyReviewsPage } from "./pages/MyReviewsPage";
import { ParticipantDetailsPage } from "./pages/ParticipantDetailsPage";
import { DeliveryDetailsPage } from "./pages/DeliveryDetailsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { PromoCodesPage } from "./pages/PromoCodesPage";
import { LuxePointsPage } from "./pages/LuxePointsPage";
import { GiftCardsPage } from "./pages/GiftCardsPage";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootProvider,
    children: [
      {
        Component: Layout,
        children: [
          { index: true, Component: HomePage },
          { path: "search", Component: SearchPage },
          { path: "tour/:id", Component: TourDetailPage },
          { path: "cart", Component: CartPage },
          { path: "checkout", Component: CheckoutPage },
          { path: "bookings", Component: BookingsPage },
          { path: "vendor", Component: VendorDashboard },
          { path: "admin", Component: AdminDashboard },
          { path: "promo/:id", Component: PromoDetailPage },
          { path: "profile", Component: UserProfilePage },
          { path: "profile/edit", Component: EditProfilePage },
          { path: "profile/wishlist", Component: WishlistPage },
          { path: "profile/reviews", Component: MyReviewsPage },
          { path: "profile/participants", Component: ParticipantDetailsPage },
          { path: "profile/delivery", Component: DeliveryDetailsPage },
          { path: "profile/settings", Component: SettingsPage },
          { path: "profile/promo-codes", Component: PromoCodesPage },
          { path: "profile/luxe-points", Component: LuxePointsPage },
          { path: "profile/gift-cards", Component: GiftCardsPage },
        ],
      },
      { path: "login", Component: LoginPage },
      { path: "register", Component: RegisterPage },
      // Route khusus vendor yang belum diapprove — di luar Layout agar fullscreen
      { path: "vendor-pending", Component: VendorPendingPage },
    ],
  },
]);
