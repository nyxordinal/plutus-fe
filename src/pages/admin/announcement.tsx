import { MaintenanceControl } from "@component/Maintenance";
import { API } from "@api";
import { ProtectRoute } from "@auth";
import Admin from "@layout/Admin";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

type Notice = { en: string; id: string; published: boolean };
const path = "/admin/announcement";

function AnnouncementPage() {
  const indonesian = useRouter().locale === "id";
  const title = indonesian ? "Pengumuman" : "Announcements";
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    API.get(path)
      .then(({ data }) => setNotice(data))
      .catch((error) =>
        setStatus(
          error.status === 403
            ? indonesian
              ? "Khusus admin."
              : "Admin access required."
            : indonesian
            ? "Gagal memuat pengumuman."
            : "Could not load the announcement."
        )
      );
  }, [indonesian]);

  async function save(published: boolean) {
    if (!notice || busy) return;
    setBusy(true);
    setStatus("");
    try {
      const { data } = await API.put(path, { ...notice, published });
      setNotice(data);
      window.dispatchEvent(new Event("announcementChanged"));
      setStatus(indonesian ? "Perubahan disimpan." : "Changes saved.");
    } catch {
      setStatus(
        indonesian ? "Gagal menyimpan perubahan." : "Could not save changes."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Admin name={title} customUrl={path}>
      <main className="min-h-screen bg-blueGray-800 pt-24 pb-16 px-4">
        {notice && <MaintenanceControl />}
        <section className="max-w-xl mx-auto bg-white rounded-lg shadow-lg p-5 text-blueGray-700">
          <h1 className="text-2xl font-bold">{title}</h1>
          {notice && (
            <fieldset disabled={busy}>
              <p className="text-sm mt-2">
                {notice.published
                  ? indonesian
                    ? "Tampil di semua halaman."
                    : "Published on all pages."
                  : indonesian
                  ? "Disembunyikan."
                  : "Hidden from visitors."}
              </p>
              {(["en", "id"] as const).map((lang) => (
                <label className="block mt-6 text-sm font-semibold" key={lang}>
                  {lang === "en"
                    ? indonesian
                      ? "Bahasa Inggris (wajib untuk publikasi)"
                      : "English (required to publish)"
                    : indonesian
                    ? "Bahasa Indonesia (opsional)"
                    : "Indonesian (optional)"}
                  <textarea
                    className="block mt-2 w-full rounded border border-blueGray-300 p-3 font-normal"
                    rows={3}
                    maxLength={500}
                    value={notice[lang]}
                    onChange={(event) => {
                      setStatus("");
                      setNotice({ ...notice, [lang]: event.target.value });
                    }}
                  />
                </label>
              ))}
              <p className="mt-2 text-xs">
                {indonesian
                  ? "Jika terjemahan kosong, teks bahasa Inggris akan ditampilkan."
                  : "Visitors see English when the Indonesian translation is blank."}
              </p>
              <div className="mt-6 flex flex-wrap">
                <button
                  type="button"
                  className="bg-lightBlue-600 text-white rounded px-4 py-3 mr-2 mb-2 text-sm font-bold"
                  disabled={!notice.en.trim()}
                  onClick={() => save(true)}
                >
                  {indonesian ? "Publikasikan" : "Publish"}
                </button>
                <button
                  type="button"
                  className="bg-blueGray-100 rounded px-4 py-3 mb-2 text-sm font-bold"
                  onClick={() => save(false)}
                >
                  {notice.published
                    ? indonesian
                      ? "Simpan dan sembunyikan"
                      : "Save and unpublish"
                    : indonesian
                    ? "Simpan draf"
                    : "Save draft"}
                </button>
              </div>
            </fieldset>
          )}
          <p role="status" className="mt-2 text-sm">
            {status ||
              ((!notice || busy) && (indonesian ? "Memuat..." : "Loading..."))}
          </p>
        </section>
      </main>
    </Admin>
  );
}

export default ProtectRoute(AnnouncementPage);
