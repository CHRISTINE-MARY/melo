import { Request, Response, NextFunction } from "express";
import { readAccessToken } from "../lib/auth-cookies";
import { supabaseAdmin } from "../lib/supabase";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email?: string;
    name?: string;
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const accessToken = readAccessToken(req);

    if (!accessToken) {
      return res.status(401).json({
        message: "Not authenticated",
      });
    }

    const {
      data: { user },
      error,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (error || !user) {
      return res.status(401).json({
        message: "Invalid or expired access token",
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      name:
        user.user_metadata?.full_name ??
        user.user_metadata?.name,
    };

    next();
  } catch (error) {
    console.error("Auth middleware error:", error);

    return res.status(500).json({
      message: "Authentication failed",
    });
  }
}