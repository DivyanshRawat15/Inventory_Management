import pool from "../config/db.js";

export const createProduct = async ({
  name,
  price,
  category,
  inventory_quantity,
  description = "No description added",
  image = null,
}) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO products (name, price, category, inventory_quantity, description, image)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, price, category, inventory_quantity, description, image]
    );

    await connection.query("INSERT INTO inventory (product_id, quantity) VALUES (?, ?)", [
      result.insertId,
      inventory_quantity,
    ]);

    await connection.commit();

    return {
      id: result.insertId,
      name,
      price,
      category,
      inventory_quantity,
      description,
      image,
      quantity: inventory_quantity,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const resolveSortClause = (sort) => {
  switch (sort) {
    case "price_asc":
      return "p.price ASC";
    case "price_desc":
      return "p.price DESC";
    case "name_asc":
      return "p.name ASC";
    default:
      return "p.id DESC";
  }
};

export const getProducts = async ({
  page,
  limit,
  offset,
  search = "",
  category = "",
  stock = "",
  sort = "",
}) => {
  const conditions = [];
  const values = [];

  if (search) {
    conditions.push("(p.name LIKE ? OR p.category LIKE ?)");
    values.push(`%${search}%`, `%${search}%`);
  }

  if (category) {
    conditions.push("p.category = ?");
    values.push(category);
  }

  if (stock === "healthy") {
    conditions.push("COALESCE(i.quantity, p.inventory_quantity, 0) > ?");
    values.push(Number(process.env.LOW_STOCK_THRESHOLD || 10));
  }

  if (stock === "low") {
    conditions.push("COALESCE(i.quantity, p.inventory_quantity, 0) > 0");
    conditions.push("COALESCE(i.quantity, p.inventory_quantity, 0) <= ?");
    values.push(Number(process.env.LOW_STOCK_THRESHOLD || 10));
  }

  if (stock === "out") {
    conditions.push("COALESCE(i.quantity, p.inventory_quantity, 0) = 0");
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const orderBy = resolveSortClause(sort);

  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.price, p.category, p.inventory_quantity,
            p.description, p.image,
            COALESCE(i.quantity, p.inventory_quantity, 0) AS quantity
     FROM products p
     LEFT JOIN inventory i ON i.product_id = p.id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM products p
     LEFT JOIN inventory i ON i.product_id = p.id
     ${whereClause}`,
    values
  );

  return {
    items: rows,
    total: countRows[0].total,
  };
};

export const getProductsForExport = async () => {
  const [rows] = await pool.query(
    `SELECT p.name, p.price, p.category, COALESCE(i.quantity, p.inventory_quantity, 0) AS inventory_quantity
            , p.description, p.image
     FROM products p
     LEFT JOIN inventory i ON i.product_id = p.id
     ORDER BY p.id DESC`
  );
  return rows;
};

export const getProductById = async (id) => {
  const [rows] = await pool.query(
    `SELECT id, name, price, category, inventory_quantity,
            COALESCE(description, 'No description added') AS description,
            image
     FROM products
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
};

export const updateProduct = async (
  id,
  { name, price, category, inventory_quantity, description, image }
) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await connection.query(
      `UPDATE products
       SET name = ?, price = ?, category = ?, inventory_quantity = ?, description = ?, image = ?
       WHERE id = ?`,
      [name, price, category, inventory_quantity, description, image, id]
    );

    await connection.query(
      `INSERT INTO inventory (product_id, quantity)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)`,
      [id, inventory_quantity]
    );

    await connection.commit();

    const product = await getProductById(id);
    return {
      ...product,
      quantity: product?.inventory_quantity,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const deleteProduct = async (id) => {
  await pool.query("DELETE FROM products WHERE id = ?", [id]);
};

export const bulkCreateProducts = async (products) => {
  for (const product of products) {
    await createProduct(product);
  }
};
