import { query } from "../db/connection.js";
import { hashPassword } from "../utils/password.js";

export const seedDatabase = async () => {
  try {
    // Create roles
    const roleResult = await query(
      `INSERT INTO roles (name, description) VALUES ($1, $2), ($3, $4), ($5, $6)
       ON CONFLICT (name) DO NOTHING
       RETURNING id, name`,
      [
        "admin",
        "Administrator with full access",
        "editor",
        "Editor can create and publish posts",
        "user",
        "Regular user",
      ]
    );

    console.log("Created roles:", roleResult.rows);

    // Create permissions
    const permResult = await query(
      `INSERT INTO permissions (name, description) VALUES
       ($1, $2), ($3, $4), ($5, $6), ($7, $8), ($9, $10)
       ON CONFLICT (name) DO NOTHING
       RETURNING id, name`,
      [
        "create_post",
        "Can create posts",
        "edit_post",
        "Can edit posts",
        "delete_post",
        "Can delete posts",
        "manage_users",
        "Can manage users",
        "manage_comments",
        "Can manage comments",
      ]
    );

    console.log("Created permissions:", permResult.rows);

    // Assign permissions to roles
    await query(
      `INSERT INTO role_permissions (role_id, permission_id)
       SELECT r.id, p.id FROM roles r, permissions p
       WHERE r.name = 'admin'
       ON CONFLICT DO NOTHING`
    );

    await query(
      `INSERT INTO role_permissions (role_id, permission_id)
       SELECT r.id, p.id FROM roles r, permissions p
       WHERE r.name = 'editor' AND p.name IN ('create_post', 'edit_post', 'delete_post')
       ON CONFLICT DO NOTHING`
    );

    // Create test users
    const adminPass = await hashPassword("admin@123456");
    const editorPass = await hashPassword("editor@123456");
    const userPass = await hashPassword("user@123456");

    const userResult = await query(
      `INSERT INTO users (email, username, password_hash, role_id, is_active)
       SELECT $1, $2, $3, id, true FROM roles WHERE name = 'admin'
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email, username`,
      ["admin@example.com", "admin", adminPass]
    );

    const editorResult = await query(
      `INSERT INTO users (email, username, password_hash, role_id, is_active)
       SELECT $1, $2, $3, id, true FROM roles WHERE name = 'editor'
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email, username`,
      ["editor@example.com", "editor", editorPass]
    );

    const regularUserResult = await query(
      `INSERT INTO users (email, username, password_hash, role_id, is_active)
       SELECT $1, $2, $3, id, true FROM roles WHERE name = 'user'
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email, username`,
      ["user@example.com", "john_doe", userPass]
    );

    console.log("Created users:", {
      admin: userResult.rows[0],
      editor: editorResult.rows[0],
      user: regularUserResult.rows[0],
    });

    console.log("Database seeded successfully!");
    console.log("Test credentials:");
    console.log("  Admin: admin@example.com / admin@123456");
    console.log("  Editor: editor@example.com / editor@123456");
    console.log("  User: user@example.com / user@123456");
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
};

// Run seed when called directly
seedDatabase().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
