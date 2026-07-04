import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import Landing from "./pages/Landing";
import ShareWrapped from "./pages/ShareWrapped";
import Dashboard from "./pages/Dashboard";
import AdminLogin from "./pages/AdminLogin";
import AdminHome from "./pages/AdminHome";
import AdminNewCampaign from "./pages/AdminNewCampaign";
import AdminReview from "./pages/AdminReview";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-center" richColors />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/share/:leafNo" element={<ShareWrapped />} />
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Admin — Google OAuth 2.0 gated (backend handles the callback) */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminHome />} />
        <Route path="/admin/new" element={<AdminNewCampaign />} />
        <Route path="/admin/review/:id" element={<AdminReview />} />
      </Routes>
    </BrowserRouter>
  );
}

