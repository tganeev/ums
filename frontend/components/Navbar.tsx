"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearAuthSession, useAuthUser } from "@/lib/authStorage";

export default function Navbar() {
  const router = useRouter();
  const user = useAuthUser();

  const handleLogout = () => {
    clearAuthSession();
    router.push("/");
  };

  if (user) {
    return (
      <nav className="flex items-center gap-3">
        <Link
          href={user.role === "ADMIN" ? "/admin" : "/"}
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          {user.email || user.name}
        </Link>
        <button
          onClick={handleLogout}
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          Log out
        </button>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-3">
      <Link
        href="/login"
        className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
      >
        Log in
      </Link>
      <Link
        href="/register"
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
      >
        Sign up
      </Link>
    </nav>
  );
}
