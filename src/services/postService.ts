import { query } from "../db/connection.js";
import type { Post, PostWithAuthor, PaginatedResponse } from "../types/init.js";
import { generateSlug } from "../utils/validation.js";

export class PostService {
  static async createPost(
    userId: number,
    title: string,
    content: string,
    excerpt?: string,
    status: string = "draft"
  ): Promise<Post> {
    const slug = generateSlug(title);
    const result = await query(
      `INSERT INTO posts (user_id, title, slug, content, excerpt, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, title, slug, content, excerpt || null, status]
    );

    return result.rows[0];
  }

  static async getPostById(
    postId: number,
    includeDeleted = false
  ): Promise<PostWithAuthor> {
    const deletedFilter = includeDeleted ? "" : "AND p.deleted_at IS NULL";
    const result = await query(
      `SELECT 
        p.id, p.user_id, p.title, p.slug, p.content, p.excerpt, p.status,
        p.published_at, p.created_at, p.updated_at,
        u.id as author_id, u.email, u.username,
        COUNT(DISTINCT c.id) as comments_count,
        COUNT(DISTINCT l.id) as likes_count
       FROM posts p
       LEFT JOIN users u ON p.user_id = u.id
       LEFT JOIN comments c ON p.id = c.post_id AND c.deleted_at IS NULL
       LEFT JOIN likes l ON p.id = l.post_id
       WHERE p.id = $1 ${deletedFilter}
       GROUP BY p.id, u.id`,
      [postId]
    );

    if (result.rows.length === 0) {
      throw new Error("Post not found");
    }

    const row = result.rows[0];
    return {
      id: row.id,
      user_id: row.user_id,
      title: row.title,
      slug: row.slug,
      content: row.content,
      excerpt: row.excerpt,
      status: row.status,
      published_at: row.published_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
      author: {
        id: row.author_id,
        email: row.email,
        username: row.username,
      } as any,
      comments_count: parseInt(row.comments_count),
      likes_count: parseInt(row.likes_count),
    };
  }

  static async getPostsByUser(
    userId: number,
    page: number = 1,
    limit: number = 10,
    status?: string
  ): Promise<PaginatedResponse<PostWithAuthor>> {
    let whereClause = `p.user_id = $1 AND p.deleted_at IS NULL`;
    const params: any[] = [userId];

    if (status) {
      whereClause += ` AND p.status = $2`;
      params.push(status);
    }

    const countResult = await query(
      `SELECT COUNT(*) as total FROM posts p WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total);
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT 
        p.id, p.user_id, p.title, p.slug, p.content, p.excerpt, p.status,
        p.published_at, p.created_at, p.updated_at,
        COUNT(DISTINCT c.id) as comments_count,
        COUNT(DISTINCT l.id) as likes_count
       FROM posts p
       LEFT JOIN comments c ON p.id = c.post_id AND c.deleted_at IS NULL
       LEFT JOIN likes l ON p.id = l.post_id
       WHERE ${whereClause}
       GROUP BY p.id
       ORDER BY p.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    return {
      data: result.rows.map((row) => ({
        id: row.id,
        user_id: row.user_id,
        title: row.title,
        slug: row.slug,
        content: row.content,
        excerpt: row.excerpt,
        status: row.status,
        published_at: row.published_at,
        created_at: row.created_at,
        updated_at: row.updated_at,
        comments_count: parseInt(row.comments_count),
        likes_count: parseInt(row.likes_count),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async publishPost(postId: number, userId: number): Promise<Post> {
    const result = await query(
      `UPDATE posts
       SET status = 'published', published_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
       RETURNING *`,
      [postId, userId]
    );

    if (result.rows.length === 0) {
      throw new Error("Post not found or unauthorized");
    }

    return result.rows[0];
  }

  static async updatePost(
    postId: number,
    userId: number,
    data: Partial<{ title: string; content: string; excerpt: string }>
  ): Promise<Post> {
    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (data.title) {
      updates.push(`title = $${paramIndex}`);
      params.push(data.title);
      paramIndex++;
    }
    if (data.content) {
      updates.push(`content = $${paramIndex}`);
      params.push(data.content);
      paramIndex++;
    }
    if (data.excerpt !== undefined) {
      updates.push(`excerpt = $${paramIndex}`);
      params.push(data.excerpt);
      paramIndex++;
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    const result = await query(
      `UPDATE posts
       SET ${updates.join(", ")}
       WHERE id = $${paramIndex} AND user_id = $${
        paramIndex + 1
      } AND deleted_at IS NULL
       RETURNING *`,
      [...params, postId, userId]
    );

    if (result.rows.length === 0) {
      throw new Error("Post not found or unauthorized");
    }

    return result.rows[0];
  }

  static async deletePost(postId: number, userId: number): Promise<void> {
    await query(
      `UPDATE posts
       SET deleted_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2`,
      [postId, userId]
    );
  }

  static async getPublishedPosts(
    page: number = 1,
    limit: number = 10,
    sortBy: string = "published_at",
    sortOrder: "ASC" | "DESC" = "DESC"
  ): Promise<PaginatedResponse<PostWithAuthor>> {
    const allowedSortBy = ["published_at", "created_at", "title"];
    const sort = allowedSortBy.includes(sortBy) ? sortBy : "published_at";

    const countResult = await query(
      `SELECT COUNT(*) as total FROM posts WHERE status = 'published' AND deleted_at IS NULL`
    );

    const total = parseInt(countResult.rows[0].total);
    const offset = (page - 1) * limit;
    const result = await query(
      `SELECT 
        p.id, p.user_id, p.title, p.slug, p.content, p.excerpt, p.status,
        p.published_at, p.created_at, p.updated_at,
        u.id as author_id, u.email, u.username,
        COUNT(DISTINCT c.id) as comments_count,
        COUNT(DISTINCT l.id) as likes_count
       FROM posts p
       LEFT JOIN users u ON p.user_id = u.id
       LEFT JOIN comments c ON p.id = c.post_id AND c.deleted_at IS NULL
       LEFT JOIN likes l ON p.id = l.post_id
       WHERE p.status = 'published' AND p.deleted_at IS NULL
       GROUP BY p.id, u.id
       ORDER BY p.${sort} ${sortOrder}
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    return {
      data: result.rows.map((row) => ({
        id: row.id,
        user_id: row.user_id,
        title: row.title,
        slug: row.slug,
        content: row.content,
        excerpt: row.excerpt,
        status: row.status,
        published_at: row.published_at,
        created_at: row.created_at,
        updated_at: row.updated_at,
        author: {
          id: row.author_id,
          email: row.email,
          username: row.username,
        } as any,
        comments_count: parseInt(row.comments_count),
        likes_count: parseInt(row.likes_count),
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
