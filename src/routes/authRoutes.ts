import { Router, type Request, type Response } from "express";
import { AuthService } from "../services/authService.js";
import { authMiddleware } from "../middleware/auth.js";
import {
  validateEmail,
  validatePassword,
  validateUsername,
} from "../utils/validation.js";

const router = Router();

// Register
router.post("/register", async (req: Request, res: Response) => {
  try {
    const { email, username, password } = req.body;

    if (!email || !validateEmail(email)) {
      return res.status(400).json({ error: "Invalid email" });
    }

    if (!username || !validateUsername(username)) {
      return res
        .status(400)
        .json({ error: "Username must be 3-50 characters" });
    }

    if (!password || !validatePassword(password)) {
      return res
        .status(400)
        .json({ error: "Password must be at least 8 characters" });
    }

    const user = await AuthService.registerUser(email, username, password);
    res.status(201).json({ data: user });
  } catch (error: any) {
    if (error.message.includes("duplicate key")) {
      return res
        .status(409)
        .json({ error: "Email or username already exists" });
    }
    res.status(500).json({ error: error.message });
  }
});

// Login
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    const result = await AuthService.authenticateUser(email, password);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
});

// Refresh token
router.post("/refresh", async (req: Request, res: Response) => {
  try {
    const { userId, refreshToken } = req.body;

    if (!userId || !refreshToken) {
      return res
        .status(400)
        .json({ error: "userId and refreshToken required" });
    }

    const tokens = await AuthService.refreshAccessToken(userId, refreshToken);
    res.json(tokens);
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
});

// Logout
router.post("/logout", authMiddleware, async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await AuthService.revokeRefreshToken(refreshToken);
    }
    res.json({ message: "Logged out successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get current user
router.get("/me", authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = await AuthService.getUserById(req.user!.userId);
    res.json({ data: user });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
