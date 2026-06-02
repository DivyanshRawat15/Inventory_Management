import pool from "../config/db.js";

export const createUser = async ({
  name,
  email,
  password,
  role = "user",
  gender = "",
  image = "",
  number = "",
}) => {
  const [result] = await pool.query(
    "INSERT INTO users (name, email, password, role, gender, image, number) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [name, email, password, role, gender || null, image || null, number || null]
  );

  return { id: result.insertId, name, email, role, gender, image, number };
};

export const findUserByEmail = async (email) => {
  const [rows] = await pool.query("SELECT * FROM users WHERE email = ? LIMIT 1", [email]);
  return rows[0] || null;
};

export const findUserById = async (id) => {
  const [rows] = await pool.query(
    "SELECT id, name, email, role, gender, image, number FROM users WHERE id = ? LIMIT 1",
    [id]
  );
  return rows[0] || null;
};

export const getAllUsers = async ({ page, limit, offset, search = "", role = "" }) => {
  const conditions = [];
  const values = [];

  if (search) {
    const numericSearch = Number(search);

    if (Number.isInteger(numericSearch)) {
      conditions.push("(name LIKE ? OR email LIKE ? OR id = ?)");
      values.push(`%${search}%`, `%${search}%`, numericSearch);
    } else {
      conditions.push("(name LIKE ? OR email LIKE ?)");
      values.push(`%${search}%`, `%${search}%`);
    }
  }

  if (role) {
    conditions.push("role = ?");
    values.push(role);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await pool.query(
    `SELECT id, name, email, role, gender, image, number
     FROM users
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM users
     ${whereClause}`,
    values
  );

  return {
    items: rows,
    total: countRows[0].total,
  };
};

export const getUsersForExport = async () => {
  const [rows] = await pool.query(
    "SELECT name, email, role, gender, number FROM users ORDER BY id DESC"
  );
  return rows;
};

export const updateUserById = async (
  id,
  { name, email, role, gender = "", image = "", number = "", password }
) => {
  if (password) {
    await pool.query(
      "UPDATE users SET name = ?, email = ?, role = ?, gender = ?, image = ?, number = ?, password = ? WHERE id = ?",
      [name, email, role, gender || null, image || null, number || null, password, id]
    );
  } else {
    await pool.query(
      "UPDATE users SET name = ?, email = ?, role = ?, gender = ?, image = ?, number = ? WHERE id = ?",
      [name, email, role, gender || null, image || null, number || null, id]
    );
  }

  return findUserById(id);
};

export const deleteUserById = async (id) => {
  await pool.query("DELETE FROM users WHERE id = ?", [id]);
};

export const updateUserPassword = async (id, password) => {
  await pool.query("UPDATE users SET password = ? WHERE id = ?", [password, id]);
};
