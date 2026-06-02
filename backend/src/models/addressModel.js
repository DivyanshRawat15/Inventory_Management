import pool from "../config/db.js";

const mapAddress = (row) =>
  row
    ? {
        ...row,
        is_default: Boolean(row.is_default),
      }
    : null;

export const getAddressesByUserId = async (userId) => {
  const [rows] = await pool.query(
    `SELECT id, user_id, name, phone, address_line, city, state, pincode, is_default, created_at
     FROM addresses
     WHERE user_id = ?
     ORDER BY is_default DESC, id DESC`,
    [userId]
  );

  return rows.map(mapAddress);
};

export const getAddressById = async (id) => {
  const [rows] = await pool.query(
    `SELECT id, user_id, name, phone, address_line, city, state, pincode, is_default, created_at
     FROM addresses
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return mapAddress(rows[0] || null);
};

export const createAddress = async ({
  user_id,
  name,
  phone,
  address_line,
  city,
  state,
  pincode,
  is_default,
}) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [[countRow]] = await connection.query(
      "SELECT COUNT(*) AS total FROM addresses WHERE user_id = ?",
      [user_id]
    );

    const shouldBeDefault = Boolean(is_default) || Number(countRow.total) === 0;

    if (shouldBeDefault) {
      await connection.query("UPDATE addresses SET is_default = FALSE WHERE user_id = ?", [user_id]);
    }

    const [result] = await connection.query(
      `INSERT INTO addresses (
        user_id, name, phone, address_line, city, state, pincode, is_default
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [user_id, name, phone, address_line, city, state, pincode, shouldBeDefault]
    );

    await connection.commit();
    return getAddressById(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const updateAddressById = async (
  id,
  { user_id, name, phone, address_line, city, state, pincode, is_default }
) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    if (is_default) {
      await connection.query("UPDATE addresses SET is_default = FALSE WHERE user_id = ?", [user_id]);
    }

    await connection.query(
      `UPDATE addresses
       SET name = ?, phone = ?, address_line = ?, city = ?, state = ?, pincode = ?, is_default = ?
       WHERE id = ?`,
      [name, phone, address_line, city, state, pincode, Boolean(is_default), id]
    );

    await connection.commit();
    return getAddressById(id);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const deleteAddressById = async (id) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [[existing]] = await connection.query(
      "SELECT id, user_id, is_default FROM addresses WHERE id = ? LIMIT 1 FOR UPDATE",
      [id]
    );

    if (!existing) {
      await connection.rollback();
      return false;
    }

    await connection.query("DELETE FROM addresses WHERE id = ?", [id]);

    if (existing.is_default) {
      const [[nextDefault]] = await connection.query(
        `SELECT id
         FROM addresses
         WHERE user_id = ?
         ORDER BY id ASC
         LIMIT 1`,
        [existing.user_id]
      );

      if (nextDefault) {
        await connection.query("UPDATE addresses SET is_default = TRUE WHERE id = ?", [nextDefault.id]);
      }
    }

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
