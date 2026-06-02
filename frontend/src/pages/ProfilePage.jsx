import { useEffect, useState } from "react";
import PageCard from "../components/PageCard";
import { useAuth } from "../context/AuthContext";
import authService from "../services/authService";

const getProfileImageSrc = (imagePath) => {
  if (!imagePath) {
    return "";
  }

  if (/^https?:\/\//i.test(imagePath)) {
    return imagePath;
  }

  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
  const baseUrl = apiUrl.replace(/\/api\/?$/, "");
  const normalizedPath = imagePath.startsWith("/") ? imagePath : `/${imagePath}`;

  return `${baseUrl}${normalizedPath}`;
};

const ProfilePage = () => {
  const { user, refreshProfile, updateStoredUser, logout } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    gender: "",
    image: "",
    number: "",
    password: "",
  });
  const [imageFile, setImageFile] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const profile = await refreshProfile();
        setForm({
          name: profile.name || "",
          email: profile.email || "",
          gender: profile.gender || "",
          image: profile.image || "",
          number: profile.number || "",
          password: "",
        });
        setImageFile(null);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load profile");
      }
    };

    loadProfile();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("email", form.email);
      formData.append("gender", form.gender);
      formData.append("number", form.number);

      if (form.password) {
        formData.append("password", form.password);
      }

      if (imageFile) {
        formData.append("image", imageFile);
      }

      const updated = await authService.updateProfile(formData);
      updateStoredUser(updated);
      setForm((current) => ({ ...current, image: updated.image || current.image, password: "" }));
      setImageFile(null);
      setMessage("Profile updated successfully");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update profile");
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm("Are you sure you want to delete your account?");

    if (!confirmed) {
      return;
    }

    try {
      await authService.deleteProfile();
      logout();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete account");
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
      <PageCard title="Profile Summary">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-3xl bg-slate-100">
            {form.image ? (
              <img
                alt={form.name || "Profile"}
                className="h-64 w-full object-cover"
                src={getProfileImageSrc(form.image)}
              />
            ) : (
              <div className="flex h-64 items-center justify-center bg-slate-950 text-6xl font-extrabold text-white">
                {(user?.name || "U").slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <div>
            <p className="text-2xl font-extrabold text-slate-900">{form.name || "User"}</p>
            <p className="text-sm text-slate-500">{form.email}</p>
          </div>
          <div className="grid gap-3 rounded-3xl bg-slate-50 p-4 text-sm text-slate-600">
            <p>
              <span className="font-semibold text-slate-900">Role:</span> {user?.role || "user"}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Gender:</span> {form.gender || "Not set"}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Phone:</span> {form.number || "Not set"}
            </p>
          </div>
        </div>
      </PageCard>

      <PageCard title="Edit Profile">
        <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Name"
            required
          />
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Email"
            required
          />
          <select
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
            className="rounded-2xl border border-slate-200 px-4 py-3"
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
          <input
            value={form.number}
            onChange={(e) => setForm({ ...form, number: e.target.value })}
            className="rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Phone number"
          />
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            className="md:col-span-2 rounded-2xl border border-slate-200 px-4 py-3"
          />
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="md:col-span-2 rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="New password (optional)"
          />
          {message ? <p className="md:col-span-2 text-sm text-emerald-600">{message}</p> : null}
          {error ? <p className="md:col-span-2 text-sm text-red-600">{error}</p> : null}
          <div className="md:col-span-2 flex flex-wrap gap-3">
            <button className="rounded-2xl bg-slate-950 px-5 py-3 font-semibold text-white">
              Save profile
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-2xl border border-red-200 px-5 py-3 font-semibold text-red-600"
            >
              Delete account
            </button>
          </div>
        </form>
      </PageCard>
    </div>
  );
};

export default ProfilePage;
