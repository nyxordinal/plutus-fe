import { AuthAPI } from "@api";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

type Announcement = { en?: string; id?: string };

export default function AnnouncementBanner({ className = "" }) {
  const { locale } = useRouter();
  const [notice, setNotice] = useState<Announcement>({});

  useEffect(() => {
    let active = true;
    async function loadNotice() {
      try {
        const response = await AuthAPI.get("/announcement");
        if (active) setNotice(response.data.data || {});
      } catch {
        // A missing or invalid notice should leave the page usable.
      }
    }
    loadNotice();
    const timer = window.setInterval(loadNotice, 60000);
    window.addEventListener("announcementChanged", loadNotice);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("announcementChanged", loadNotice);
    };
  }, []);

  const translated = locale === "id" ? notice.id : notice.en;
  const message =
    (typeof translated === "string" && translated.trim()) ||
    (typeof notice.en === "string" && notice.en.trim());
  if (!message) return null;

  return (
    <div className={className}>
      <div
        role="status"
        className="relative z-10 bg-orange-200 text-blueGray-800 text-center text-sm font-semibold px-4 py-3 break-words"
      >
        <i className="fas fa-bullhorn mr-2" aria-hidden="true" />
        {message}
      </div>
    </div>
  );
}
