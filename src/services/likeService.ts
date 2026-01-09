import { query } from "../db/connection.js";
import type { Like } from "../types/init.js";

export class LikeService {
  static async likePost(postId: number, userId: number): Promise<Like> {
    const result = await query(
      `INSERT INTO likes (post_id, user_id) VALUES ($1, $2)
         ON CONFLICT DO NOTHING
         RETURNING *`,
      [postId, userId]
    );

    if (result.rows.length === 0) {
      // Already liked, return the existing like
      const existing = await query(
        `SELECT * FROM likes WHERE post_id = $1 AND user_id = $2`,
        [postId, userId]
      );
      return existing.rows[0];
    }

    return result.rows[0];
  }

  static async unlikePost(postId: number, userId: number): Promise<void> {
    await query(`DELETE FROM likes WHERE post_id = $1 AND user_id = $2`, [
      postId,
      userId,
    ]);
  }

  static async getLikeCount(postId: number): Promise<number> {
    const result = await query(
      `SELECT COUNT(*) as count FROM likes WHERE post_id = $1`,
      [postId]
    );

    return parseInt(result.rows[0].count);
  }
}
