import { Router, type Request, type Response } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { query } from "../db/connection.js";

const router = Router();

// Get all users (paginated)
router.get("/", async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit as string) || 10)
    );
    const offset = (page - 1) * limit;

    const countResult = await query(
      `SELECT COUNT(*) as total FROM users WHERE deleted_at IS NULL`
    );

    const result = await query(
      `SELECT id, email, username, role_id, is_active, created_at, updated_at
       FROM users
       WHERE deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const total = parseInt(countResult.rows[0].total);

    res.json({
      data: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get user by ID
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const result = await query(
      `SELECT id, email, username, role_id, is_active, created_at, updated_at
       FROM users
       WHERE id = $1 AND deleted_at IS NULL`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ data: result.rows[0] });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete user (soft delete)
router.delete("/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: "User ID is required" });
    }

    const targetUserId = parseInt(id, 10);
    if (isNaN(targetUserId)) {
      return res.status(400).json({ error: "Invalid User ID format" });
    }

    if (req.user!.userId !== targetUserId) {
      return res.status(403).json({ error: "Cannot delete other users" });
    }

    await query(
      `UPDATE users SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [targetUserId]
    );

    res.json({ message: "User deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
