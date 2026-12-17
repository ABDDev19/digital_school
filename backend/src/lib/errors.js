export class HttpError extends Error {
  constructor(status, message, code = "REQUEST_FAILED") {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

export function notFound(req, res) {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested API route was not found.",
    },
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error?.name === "ZodError") {
    return res.status(400).json({
      error: {
        code: "INVALID_REQUEST",
        message: "Please check the submitted fields.",
        fields: error.issues.map(({ path, message }) => ({ path, message })),
      },
    });
  }

  if (error?.code === "P2002") {
    return res.status(409).json({
      error: { code: "ALREADY_EXISTS", message: "A record with that value already exists." },
    });
  }

  if (error?.code === "P2025") {
    return res.status(404).json({
      error: { code: "NOT_FOUND", message: "The requested record was not found." },
    });
  }

  const status = Number.isInteger(error?.status) ? error.status : 500;
  if (status >= 500) {
    console.error("API request failed", {
      method: req.method,
      path: req.path,
      name: error?.name,
      code: error?.code,
    });
  }

  return res.status(status).json({
    error: {
      code: error?.codeName || error?.code || "INTERNAL_ERROR",
      message: status >= 500 ? "Something went wrong. Please try again." : error.message,
    },
  });
}
