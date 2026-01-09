import { Router, type Request, type Response } from "express";
import { authMiddleware, optionalAuthMiddleware } from "../middleware/auth.js";
import { PostService } from "../services/postService.js";
import { CommentService } from "../services/commentService.js";
import { LikeService } from "../services/likeService.js";
import { parsePaginationQuery } from "../utils/pagination.js";

const router = Router();

router.get("/", optionalAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { page, limit, sortBy, sortOrder } = parsePaginationQuery(req.query);
    const result = await PostService.getPublishedPosts(
      page,
      limit,
      sortBy,
      sortOrder
    );
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get(
  "/posts/:id",
  optionalAuthMiddleware,
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      if (!id || isNaN(parseInt(id))) {
        return res
          .status(400)
          .json({ error: "A valid numeric Post ID is required" });
      }

      const post = await PostService.getPostById(parseInt(id));
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      res.json({ data: post });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.post("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const { title, content, excerpt, status } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: "Title and content required" });
    }

    const post = await PostService.createPost(
      req.user!.userId,
      title,
      content,
      excerpt,
      status || "draft"
    );

    res.status(201).json({ data: post });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/user/:userId", async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;
    if (!userId || isNaN(parseInt(userId))) {
      return res
        .status(400)
        .json({ error: "A valid numeric User ID is required" });
    }

    const { page, limit } = parsePaginationQuery(req.query);
    const status = req.query.status as string;
    const result = await PostService.getPostsByUser(
      parseInt(userId),
      page,
      limit,
      status
    );
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    if (!id || isNaN(parseInt(id))) {
      return res
        .status(400)
        .json({ error: "A valid numeric Post ID is required" });
    }
    const post = await PostService.updatePost(
      parseInt(id),
      req.user!.userId,
      req.body
    );
    res.json({ data: post });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post(
  "/:id/publish",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      if (!id || isNaN(parseInt(id))) {
        return res
          .status(400)
          .json({ error: "A valid numeric Post ID is required" });
      }
      const post = await PostService.publishPost(
        parseInt(id),
        req.user!.userId
      );
      res.json({ data: post });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.delete("/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    if (!id || isNaN(parseInt(id))) {
      return res
        .status(400)
        .json({ error: "A valid numeric Post ID is required" });
    }
    await PostService.deletePost(parseInt(id), req.user!.userId);
    res.json({ message: "Post deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:postId/comments", async (req: Request, res: Response) => {
  try {
    const postId = req.params.postId;
    if (!postId || isNaN(parseInt(postId))) {
      return res.status(400).json({ error: "Valid Post ID required" });
    }
    const { page, limit } = parsePaginationQuery(req.query);
    const result = await CommentService.getCommentsByPost(
      parseInt(postId),
      page,
      limit
    );
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post(
  "/:postId/comments",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const postId = req.params.postId;
      const { content } = req.body;

      if (!postId || isNaN(parseInt(postId)) || !content) {
        return res.status(400).json({ error: "Post ID and content required" });
      }

      const comment = await CommentService.createComment(
        parseInt(postId),
        req.user!.userId,
        content
      );

      res.status(201).json({ data: comment });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.delete(
  "/:postId/comments/:commentId",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const commentId = req.params.commentId;
      if (!commentId || isNaN(parseInt(commentId))) {
        return res.status(400).json({ error: "Valid Comment ID required" });
      }
      await CommentService.deleteComment(parseInt(commentId), req.user!.userId);
      res.json({ message: "Comment deleted" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.post(
  "/:postId/like",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const postId = req.params.postId;
      if (!postId || isNaN(parseInt(postId))) {
        return res.status(400).json({ error: "Valid Post ID required" });
      }
      const like = await LikeService.likePost(
        parseInt(postId),
        req.user!.userId
      );
      res.status(201).json({ data: like });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.delete(
  "/:postId/like",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const postId = req.params.postId;
      if (!postId || isNaN(parseInt(postId))) {
        return res.status(400).json({ error: "Valid Post ID required" });
      }
      await LikeService.unlikePost(parseInt(postId), req.user!.userId);
      res.json({ message: "Like removed" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

export default router;
