import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, Sparkles, Upload, X, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { api, absUrl } from "../lib/api";
import { useAuth } from "../lib/auth";

const FIELDS = [
  { name: "title", label: "Campaign title", placeholder: "Help Aaravi fight Leukemia", type: "text", required: true },
  { name: "slug", label: "URL slug", placeholder: "aaravi", type: "text", required: true, hint: "lowercase, letters/numbers/hyphens" },
  { name: "patient_name", label: "Patient name", placeholder: "Aaravi", type: "text", required: true },
  { name: "patient_age", label: "Patient age", placeholder: "7", type: "number", required: true },
  { name: "patient_location", label: "Location", placeholder: "Hyderabad, Telangana", type: "text", required: true },
  { name: "diagnosis", label: "Diagnosis", placeholder: "Acute Lymphoblastic Leukemia (ALL)", type: "text", required: true },
  { name: "hospital", label: "Hospital", placeholder: "Apollo Cancer Hospital, Hyderabad", type: "text", required: true },
  { name: "goal_amount", label: "Goal amount (₹)", placeholder: "850000", type: "number", required: true },
  { name: "deadline_days", label: "Deadline (days)", placeholder: "60", type: "number", required: true, defaultValue: 60 },
  { name: "seeker_vpa", label: "Seeker UPI VPA (fallback)", placeholder: "seeker@upi", type: "text", required: true, hint: "Used only if Razorpay settlement fails" },
  { name: "seeker_account_name", label: "Seeker display name", placeholder: "EkRupee-Aaravi", type: "text", required: true },
];

const MAX_GALLERY = 5;
const MAX_SIZE_MB = 5;
const ALLOWED = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export default function AdminNewCampaign() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ deadline_days: 60, total_tiles: 2500 });
  const [story, setStory] = useState("");
  const [portrait, setPortrait] = useState(null); // { url, uploading, error }
  const [gallery, setGallery] = useState([]);      // [{ url, uploading, error }]
  const [submitting, setSubmitting] = useState(false);
  const portraitInput = useRef(null);
  const galleryInput = useRef(null);

  useEffect(() => {
    if (user === false) navigate("/admin/login", { replace: true });
  }, [user, navigate]);

  // Auth is being resolved — show a page-level loader so the form doesn't flash
  if (user === null) {
    return (
      <div className="min-h-screen bg-ink-50 flex items-center justify-center" data-testid="admin-new-loading">
        <Loader2 className="h-6 w-6 text-brand-green animate-spin" />
      </div>
    );
  }
  if (user === false) return null; // redirect in-flight

  function upd(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function validateFile(file) {
    if (!ALLOWED.includes(file.type)) return `${file.name}: only jpg, jpeg, png, webp allowed`;
    if (file.size > MAX_SIZE_MB * 1024 * 1024) return `${file.name}: exceeds ${MAX_SIZE_MB} MB`;
    return null;
  }

  async function uploadOne(file) {
    const res = await api.adminUploadImage(file);
    return res.url; // "/api/uploads/xxxxx.jpg"
  }

  async function onPortraitChange(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const err = validateFile(file);
    if (err) return toast.error(err);
    setPortrait({ uploading: true });
    try {
      const url = await uploadOne(file);
      setPortrait({ url });
    } catch (er) {
      toast.error(er.response?.data?.detail || "Portrait upload failed");
      setPortrait(null);
    }
  }

  async function onGalleryChange(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    const space = MAX_GALLERY - gallery.length;
    if (files.length > space) {
      toast.error(`Only ${space} more slot(s) available (max ${MAX_GALLERY})`);
      files.splice(space);
    }
    for (const f of files) {
      const err = validateFile(f);
      if (err) {
        toast.error(err);
        continue;
      }
      const tempKey = `${f.name}-${Date.now()}-${Math.random()}`;
      setGallery((g) => [...g, { key: tempKey, uploading: true }]);
      try {
        const url = await uploadOne(f);
        setGallery((g) => g.map((x) => (x.key === tempKey ? { url, key: tempKey } : x)));
      } catch (er) {
        toast.error(er.response?.data?.detail || `Failed: ${f.name}`);
        setGallery((g) => g.filter((x) => x.key !== tempKey));
      }
    }
  }

  function removeGallery(i) {
    setGallery((g) => g.filter((_, idx) => idx !== i));
  }

  async function submit(e) {
    e.preventDefault();
    if (!portrait?.url) return toast.error("Please upload a portrait image");
    if (gallery.some((g) => g.uploading)) return toast.error("Please wait for uploads to finish");
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        portrait_url: portrait.url,
        gallery_urls: gallery.filter((g) => g.url).map((g) => g.url),
        story: story.trim(),
        patient_age: parseInt(form.patient_age || 0, 10),
        goal_amount: parseInt(form.goal_amount || 0, 10),
        deadline_days: parseInt(form.deadline_days || 60, 10),
        total_tiles: 2500,
      };
      await api.adminCreateCampaign(payload);
      toast.success("Campaign created — sent for verification");
      navigate("/admin");
    } catch (er) {
      toast.error(er.response?.data?.detail || "Could not create campaign");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-ink-50 pb-20" data-testid="admin-new-campaign">
      <header className="sticky top-0 z-10 backdrop-blur-xl bg-ink-50/85 border-b border-ink-100">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center gap-3">
          <button
            onClick={() => navigate("/admin")}
            className="flex items-center gap-2 text-sm text-ink-500 hover:text-ink-900"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        </div>
      </header>

      <form onSubmit={submit} className="max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-spark" />
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark">
            New campaign
          </div>
        </div>
        <h1 className="font-display text-4xl md:text-5xl text-ink-900 leading-[1.02] mb-8">
          Start a new mosaic.
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FIELDS.map((f) => (
            <label key={f.name} className={f.name === "title" ? "md:col-span-2" : ""}>
              <div className="text-xs font-semibold text-ink-500 mb-1.5">
                {f.label}
                {f.required && <span className="text-coral">*</span>}
              </div>
              <input
                type={f.type}
                required={f.required}
                placeholder={f.placeholder}
                value={form[f.name] ?? f.defaultValue ?? ""}
                onChange={(e) => upd(f.name, e.target.value)}
                data-testid={`field-${f.name}`}
                className="w-full h-11 px-4 rounded-xl border border-ink-200 focus:border-brand-green focus:outline-none text-sm bg-white"
              />
              {f.hint && <div className="text-[10px] text-ink-400 mt-1">{f.hint}</div>}
            </label>
          ))}

          {/* Portrait upload */}
          <div className="md:col-span-2">
            <div className="text-xs font-semibold text-ink-500 mb-1.5">
              Portrait image <span className="text-coral">*</span>
              <span className="ml-2 text-[10px] text-ink-400 font-normal">jpg/jpeg/png/webp · max 5 MB · 1 image</span>
            </div>
            <input
              ref={portraitInput}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={onPortraitChange}
              className="hidden"
              data-testid="portrait-input"
            />
            {!portrait?.url ? (
              <button
                type="button"
                onClick={() => portraitInput.current?.click()}
                disabled={portrait?.uploading}
                className="w-full h-40 rounded-2xl border-2 border-dashed border-ink-200 hover:border-brand-green bg-white flex flex-col items-center justify-center gap-2 text-ink-500 hover:text-brand-green-dark transition"
                data-testid="portrait-upload-btn"
              >
                {portrait?.uploading ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="text-sm">Uploading…</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-6 w-6" />
                    <span className="text-sm font-semibold">Click to upload portrait</span>
                    <span className="text-[11px] text-ink-400">jpg · jpeg · png · webp · 5 MB max</span>
                  </>
                )}
              </button>
            ) : (
              <div className="relative w-40 h-40 rounded-2xl overflow-hidden border border-ink-100">
                <img src={absUrl(portrait.url)} alt="portrait" className="w-full h-full object-cover" data-testid="portrait-preview" />
                <button
                  type="button"
                  onClick={() => setPortrait(null)}
                  className="absolute top-2 right-2 h-7 w-7 rounded-full bg-ink-900/70 text-white flex items-center justify-center hover:bg-ink-900"
                  data-testid="portrait-remove"
                  title="Remove"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Gallery upload */}
          <div className="md:col-span-2">
            <div className="text-xs font-semibold text-ink-500 mb-1.5">
              Additional photos
              <span className="ml-2 text-[10px] text-ink-400 font-normal">optional · up to {MAX_GALLERY} images · 5 MB each</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {gallery.map((g, i) => (
                <div key={g.key || g.url} className="relative aspect-square rounded-xl overflow-hidden border border-ink-100 bg-ink-50" data-testid={`gallery-item-${i}`}>
                  {g.uploading ? (
                    <div className="w-full h-full flex items-center justify-center">
                      <Loader2 className="h-5 w-5 text-brand-green animate-spin" />
                    </div>
                  ) : (
                    <>
                      <img src={absUrl(g.url)} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeGallery(i)}
                        className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-ink-900/70 text-white flex items-center justify-center hover:bg-ink-900"
                        data-testid={`gallery-remove-${i}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              ))}
              {gallery.length < MAX_GALLERY && (
                <>
                  <input
                    ref={galleryInput}
                    type="file"
                    multiple
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={onGalleryChange}
                    className="hidden"
                    data-testid="gallery-input"
                  />
                  <button
                    type="button"
                    onClick={() => galleryInput.current?.click()}
                    className="aspect-square rounded-xl border-2 border-dashed border-ink-200 hover:border-brand-green bg-white flex flex-col items-center justify-center gap-1 text-ink-500 hover:text-brand-green-dark transition"
                    data-testid="gallery-add-btn"
                  >
                    <ImagePlus className="h-5 w-5" />
                    <span className="text-[10px] font-semibold">Add photo</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <label className="md:col-span-2">
            <div className="text-xs font-semibold text-ink-500 mb-1.5">
              Story <span className="text-coral">*</span>
            </div>
            <textarea
              required
              rows={7}
              placeholder="Tell the story that will move donors to add their tile…"
              value={story}
              onChange={(e) => setStory(e.target.value)}
              data-testid="field-story"
              className="w-full px-4 py-3 rounded-xl border border-ink-200 focus:border-brand-green focus:outline-none text-sm bg-white leading-relaxed"
            />
          </label>
        </div>

        <div className="mt-8 flex items-center gap-3">
          <Button size="lg" type="submit" disabled={submitting} data-testid="submit-campaign-btn">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {submitting ? "Creating…" : "Send for verification"}
          </Button>
          <Button
            size="lg"
            variant="ghost"
            type="button"
            onClick={() => navigate("/admin")}
            data-testid="cancel-campaign-btn"
          >
            Cancel
          </Button>
        </div>

        <p className="mt-5 text-xs text-ink-400">
          The campaign will go into &ldquo;Pending review&rdquo; status. Approve it from the dashboard to make
          it live.
        </p>
      </form>
    </main>
  );
}
