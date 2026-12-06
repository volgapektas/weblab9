import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

function sendUnauthorized(res) {
  res.set("WWW-Authenticate", "Bearer");
  return res.status(401).json({ error: "Authentication required" });
}

export async function requireAuth(req, res, next) {
  const authHeader = req.get("Authorization");
  if (!authHeader) {
    return sendUnauthorized(res);
  }

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer" || !parts[1]) {
    return sendUnauthorized(res);
  }

  const token = parts[1];
  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (err) {
    if (
      err?.name === "TokenExpiredError" ||
      err?.name === "JsonWebTokenError" ||
      err?.name === "NotBeforeError"
    ) {
      return sendUnauthorized(res);
    }
    return next(err);
  }

  if (
    !payload ||
    typeof payload.sub !== "string" ||
    !mongoose.isObjectIdOrHexString(payload.sub)
  ) {
    return sendUnauthorized(res);
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) {
      return sendUnauthorized(res);
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendUnauthorized(res);
    }

    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ error: "You do not have permission to perform this action" });
    }

    return next();
  };
}
