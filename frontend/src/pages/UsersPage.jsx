import { useDeferredValue, useEffect, useState } from "react";
import DataTable from "../components/DataTable";
import ExportButton from "../components/ExportButton";
import PageCard from "../components/PageCard";
import PaginationControls from "../components/PaginationControls";
import { useAuth } from "../context/AuthContext";
import dashboardService from "../services/dashboardService";

const initialForm = {
  name: "",
  email: "",
  password: "",
  role: "user",
  gender: "",
  number: "",
};

const UsersPage = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [form, setForm] = useState(initialForm);
  const [imageFile, setImageFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const deferredSearch = useDeferredValue(search);

  const loadUsers = async () => {
    const data = await dashboardService.getUsers({
      page,
      limit: 8,
      search: deferredSearch,
      role,
    });
    setUsers(data.items);
    setPagination(data.pagination);
  };

  useEffect(() => {
    loadUsers();
  }, [page, deferredSearch, role]);

  useEffect(() => {
    setPage(1);
  }, [deferredSearch, role]);

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(initialForm);
    setImageFile(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (editingId) {
      await dashboardService.updateUser(editingId, {
        ...form,
        password: form.password || undefined,
      });
    } else {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("email", form.email);
      formData.append("password", form.password);
      formData.append("role", form.role);
      formData.append("gender", form.gender);
      formData.append("number", form.number);

      if (imageFile) {
        formData.append("image", imageFile);
      }

      await dashboardService.createUser(formData);
    }

    handleCloseModal();
    loadUsers();
  };

  const handleEdit = (user) => {
    setEditingId(user.id);
    setForm({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role || "user",
      gender: user.gender || "",
      number: user.number || "",
    });
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    await dashboardService.deleteUser(id);
    if (editingId === id) {
      handleCloseModal();
    }
    loadUsers();
  };

  return (
    <>
      <PageCard
        title="Users"
        action={
          user?.role === "admin" ? (
            <div className="flex gap-2">
              <ExportButton
                label="Export CSV"
                onClick={() => dashboardService.exportResource("users", "csv")}
              />
              <ExportButton
                label="Export PDF"
                onClick={() => dashboardService.exportResource("users", "pdf")}
              />
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white"
              >
                Add User
              </button>
            </div>
          ) : null
        }
      >
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 lg:max-w-sm"
            placeholder="Search by name or email"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-2xl border border-slate-200 px-4 py-3"
          >
            <option value="">All roles</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
          </select>
        </div>

        <DataTable
          columns={[
            { key: "name", label: "Name" },
            { key: "email", label: "Email" },
            { key: "role", label: "Role" },
            { key: "gender", label: "Gender" },
            { key: "number", label: "Phone" },
            {
              key: "actions",
              label: "Actions",
              render: (_value, row) => (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(row)}
                    className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(row.id)}
                    className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600"
                  >
                    Delete
                  </button>
                </div>
              ),
            },
          ]}
          rows={users}
        />
        <PaginationControls pagination={pagination} onPageChange={setPage} />
      </PageCard>

      {/* Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={handleCloseModal}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingId ? "Edit User" : "Add User"}
              </h2>
              <button
                type="button"
                onClick={handleCloseModal}
                className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>

            {/* Modal Form */}
            <form className="space-y-4" onSubmit={handleSubmit}>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Name"
                required
              />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Email"
                required
              />
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder={editingId ? "Leave blank to keep current password" : "Password"}
                required={!editingId}
              />
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              {editingId ? null : (
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                />
              )}
              <input
                value={form.number}
                onChange={(e) => setForm({ ...form, number: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Phone number"
              />
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
              <button
                type="submit"
                className="w-full rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white"
              >
                {editingId ? "Update user" : "Add user"}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
};

export default UsersPage;