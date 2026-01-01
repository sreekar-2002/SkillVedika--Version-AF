"use client";

import { useState, Suspense } from "react";
import { api, apiSanctum } from "@/utils/axios";

import { Toaster } from "react-hot-toast";
import { FiMail, FiLock, FiEye, FiEyeOff, FiLogIn } from "react-icons/fi";
import { useRouter } from "next/navigation";

function LoginPageContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  

  /* =====================================================
     HANDLE LOGIN (SANCTUM SESSION)
  ===================================================== */
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
  
    try {
      if (!email || !password) {
        throw new Error("Email and password are required");
      }
  
      // ✅ 1️⃣ Fetch CSRF cookie (ROOT domain, Sanctum)
      await apiSanctum.get("/sanctum/csrf-cookie");
  
      // ✅ 2️⃣ Login
      const response = await api.post("/admin/login", {
        email: email.trim(),
        password: password.trim(),
      });
  
      console.log("[Login] ✅ Success:", response.data);
  
      // Optional UI data
      if (response.data?.user?.avatar) {
        sessionStorage.setItem("admin_avatar", response.data.user.avatar);
      }
  
      //_extract: await new Promise(r => setTimeout(r, 200));
      router.push("/dashboard");
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Login failed"
      );
      console.error("[Login] ❌ Error:", err);
    } finally {
      setLoading(false);
    }
  };
  

  return (
    <>
      <Toaster />

      <div
        className="min-h-screen flex items-center justify-center px-6"
        style={{ background: "#0F1E33" }}
      >
        <div
          className="w-full max-w-md bg-white shadow-2xl rounded-2xl p-8"
          style={{ borderTop: "4px solid #1A3F66" }}
        >
          <h1 className="text-3xl font-extrabold text-center mb-2 text-[#1A3F66]">
            SkillVedika Admin
          </h1>
          <p className="text-center text-gray-500 mb-6">Sign in to continue</p>

          {error && (
            <div className="bg-red-100 text-red-600 p-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            {/* EMAIL */}
            <div>
              <label className="block font-medium mb-1">Email</label>
              <div className="relative">
                <FiMail className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="email"
                  required
                  placeholder="admin@gmail.com"
                  className="w-full border rounded-lg pl-10 p-3 shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label className="block font-medium mb-1">Password</label>
              <div className="relative">
                <FiLock className="absolute left-3 top-3 text-gray-400" />
                <input
                  type={showPass ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  className="w-full border rounded-lg pl-10 pr-12 p-3 shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <span
                  className="absolute right-3 top-3 cursor-pointer text-gray-500"
                  onClick={() => setShowPass(!showPass)}
                >
                  {showPass ? <FiEyeOff /> : <FiEye />}
                </span>
              </div>
            </div>

            {/* FORGOT PASSWORD */}
            <div className="flex justify-end -mt-2 mb-2">
              <a
                href="/forgot-password"
                className="text-sm text-blue-600 hover:underline"
              >
                Forgot Password?
              </a>
            </div>

            {/* LOGIN BUTTON */}
            <button
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 bg-[#1A3F66] text-white py-3 rounded-lg font-semibold hover:bg-[#244f88] transition shadow-md"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <FiLogIn />
              )}
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center px-6"
          style={{ background: "#0F1E33" }}
        >
          <div className="text-white">Loading...</div>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
