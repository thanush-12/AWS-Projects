import { query } from "../db/connection.js";
import type { Comment } from "../types/init.js";

export class CommentService {
  static async createComment(
    postId: number,
    userId: number,
    content: string
  ): Promise<Comment> {
    const result = await query(
      `INSERT INTO comments (post_id, user_id, content)
         VALUES ($1, $2, $3)
         RETURNING *`,
      [postId, userId, content]
    );

    return result.rows[0];
  }

  static async getCommentsByPost(
    postId: number,
    page: number = 1,
    limit: number = 10
  ) {
    const countResult = await query(
      `SELECT COUNT(*) as total FROM comments
         WHERE post_id = $1 AND deleted_at IS NULL`,
      [postId]
    );

    const total = parseInt(countResult.rows[0].total);
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT c.id, c.post_id, c.user_id, c.content, c.is_approved, c.created_at,
                u.username, u.email
         FROM comments c
         LEFT JOIN users u ON c.user_id = u.id
         WHERE c.post_id = $1 AND c.deleted_at IS NULL
         ORDER BY c.created_at DESC
         LIMIT $2 OFFSET $3`,
      [postId, limit, offset]
    );

    return {
      data: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  static async deleteComment(commentId: number, userId: number): Promise<void> {
    await query(
      `UPDATE comments SET deleted_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND user_id = $2`,
      [commentId, userId]
    );
  }

  static async approveComment(commentId: number): Promise<Comment> {
    const result = await query(
      `UPDATE comments SET is_approved = true, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
      [commentId]
    );

    return result.rows[0];
  }
}
