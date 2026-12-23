import { API, AuthAPI } from "@api";
import useAuth from "@auth";
import Loader from "@component/Loader/Loader";
import AnnouncementBanner from "@component/Headers/AnnouncementBanner";
import { getTokenCookie } from "@service/cookie.service";
import { useRouter } from "next/router";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

type Status = { enabled: boolean; blocked: boolean };
const Maintenance = createContext(false);

export function MaintenanceGate({ children }: { children: ReactNode }) {
  const { locale, pathname } = useRouter();
  const { isAuthenticated, logout } = useAuth();
  const id = locale === "id";
  const [status, setStatus] = useState<Status>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let version = 0;
    async function check() {
      const current = ++version;
      const token = getTokenCookie();
      try {
        const { data } = await AuthAPI.get("/maintenance", {
          timeout: 8000,
          headers: token ? { Authorization: "Bearer " + token } : {},
        });
        if (current !== version) return;
        if (typeof data?.data?.blocked !== "boolean") throw new Error();
        setStatus(data.data);
        setFailed(false);
      } catch {
        if (current === version) setFailed(true);
      }
    }
    function updated(event: Event) {
      ++version;
      setStatus((event as CustomEvent<Status>).detail);
      setFailed(false);
    }
    function blocked() {
      ++version;
      setStatus({ enabled: true, blocked: true });
    }
    check();
    const timer = window.setInterval(check, 30000);
    window.addEventListener("focus", check);
    window.addEventListener("maintenanceChanged", check);
    window.addEventListener("maintenanceBlocked", blocked);
    window.addEventListener("maintenanceUpdated", updated);
    return () => {
      ++version;
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("maintenanceChanged", check);
      window.removeEventListener("maintenanceBlocked", blocked);
      window.removeEventListener("maintenanceUpdated", updated);
    };
  }, []);

  if (!status && !failed) return <Loader />;
  const adminLogin = pathname === "/admin/login" && !isAuthenticated;
  if ((!status || status.blocked) && !adminLogin) {
    return (
      <main className="min-h-screen bg-blueGray-800 text-white flex flex-col">
        <AnnouncementBanner />
        <section
          style={{ margin: "auto" }}
          className="max-w-xl text-center px-6 py-12"
          role="status"
        >
          <p className="uppercase font-bold text-sm tracking-wide">Plutus</p>
          <i
            className="fas fa-tools text-5xl text-lightBlue-400 mt-6"
            aria-hidden="true"
          />
          <h1 className="mt-6 text-3xl font-bold">
            {status
              ? id
                ? "Plutus sedang dalam pemeliharaan"
                : "Plutus is under maintenance"
              : id
              ? "Plutus tidak dapat dihubungi"
              : "Unable to reach Plutus"}
          </h1>
          <p className="mt-4 text-blueGray-300">
            {id
              ? "Halaman ini akan terbuka kembali secara otomatis saat layanan tersedia."
              : "This page will reopen automatically when service resumes."}
          </p>
          <button
            type="button"
            className="mt-6 rounded bg-lightBlue-600 px-6 py-3 font-bold"
            onClick={() =>
              window.dispatchEvent(new Event("maintenanceChanged"))
            }
          >
            {id ? "Periksa lagi" : "Check again"}
          </button>
          {pathname === "/admin/login" && isAuthenticated && (
            <button
              type="button"
              className="block mx-auto mt-4"
              onClick={logout}
            >
              {id ? "Keluar" : "Sign out"}
            </button>
          )}
        </section>
      </main>
    );
  }

  return (
    <Maintenance.Provider value={!!status?.enabled}>
      {children}
    </Maintenance.Provider>
  );
}

export function MaintenanceControl() {
  const enabled = useContext(Maintenance);
  const id = useRouter().locale === "id";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function toggle() {
    if (
      !enabled &&
      !window.confirm(
        id
          ? "Aktifkan pemeliharaan dan blokir akses semua pengguna selain admin?"
          : "Turn on maintenance and block access for all non-admin users?"
      )
    )
      return;
    setBusy(true);
    setError(false);
    try {
      const { data } = await API.put("/admin/maintenance", {
        enabled: !enabled,
      });
      window.dispatchEvent(
        new CustomEvent("maintenanceUpdated", { detail: data })
      );
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="max-w-xl mx-auto mb-6 bg-white rounded-lg shadow-lg p-5 text-blueGray-700">
      <h2 className="text-xl font-bold">
        {id ? "Mode pemeliharaan" : "Maintenance mode"}
      </h2>
      <p className="mt-2 text-sm" role="status">
        {enabled
          ? id
            ? "Aktif. Hanya admin yang dapat menggunakan Plutus."
            : "On. Only admins can use Plutus."
          : id
          ? "Nonaktif. Plutus tersedia untuk semua pengguna."
          : "Off. Plutus is available to everyone."}
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={toggle}
        className={
          "mt-4 text-white text-sm font-bold rounded px-4 py-3 " +
          (enabled ? "bg-lightBlue-600" : "bg-red-500")
        }
      >
        {enabled
          ? id
            ? "Akhiri pemeliharaan"
            : "End maintenance"
          : id
          ? "Mulai pemeliharaan"
          : "Start maintenance"}
      </button>
      {error && (
        <p role="alert">
          {id
            ? "Gagal mengubah mode pemeliharaan."
            : "Could not change maintenance mode."}
        </p>
      )}
    </section>
  );
}
