import React from "react";
import { useNavigate } from "react-router-dom";
import useStore from "../../store/useStore";
import ReturnsSection from "../Account/sections/ReturnsSection";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";

const ReturnsPage = () => {
  const { isAuthenticated, openAuthModal } = useStore();
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-white px-4 py-16">
        <div className="mx-auto max-w-sm rounded-2xl border border-gray-200 bg-white p-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-600">
            <LockOutlinedIcon style={{ fontSize: 28 }} />
          </div>
          <h1 className="text-xl font-semibold text-gray-900">
            Access Your Returns
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Sign in to view and manage your return requests and refunds.
          </p>
          <button
            onClick={openAuthModal}
            className="mt-6 w-full rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 transition active:scale-95"
          >
            Login / Sign Up
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-100 active:scale-95"
        >
          <ArrowBackOutlinedIcon style={{ fontSize: 18 }} />
          Back
        </button>

        {/* Returns content — full width, no account sidebar */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
          <ReturnsSection />
        </div>
      </div>
    </div>
  );
};

export default ReturnsPage;
