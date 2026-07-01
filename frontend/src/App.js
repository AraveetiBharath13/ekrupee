import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import Landing from "./pages/Landing";
import ShareWrapped from "./pages/ShareWrapped";
import Dashboard from "./pages/Dashboard";
import AdminLogin from "./pages/AdminLogin";
import AuthCallback from "./pages/AuthCallback";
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

        {/* Admin — Google-auth gated */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/callback" element={<AuthCallback />} />
        <Route path="/admin" element={<AdminHome />}
        />
        <Route path="/admin/new" element={<AdminNewCampaign />} />
        <Route path="/admin/review/:id" element={<AdminReview />} />
      </Routes>
    </BrowserRouter>
  );
}

// AdminHome is loaded directly from /admin; AuthCallback route handles the OAuth redirect.
