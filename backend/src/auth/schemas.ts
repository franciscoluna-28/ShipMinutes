import { Type } from "@sinclair/typebox";
import type { FastifySchema } from "fastify";
import { ErrorResponse } from "@/shared/typebox";

export const LoginBody = Type.Object({
  user: Type.String({ minLength: 1, maxLength: 128 }),
  password: Type.String({ minLength: 1, maxLength: 256 }),
});

export const LoginResponse = Type.Object({
  user: Type.String(),
});

export const LogoutResponse = Type.Null();

export const SessionResponse = Type.Object({
  enabled: Type.Boolean(),
  authenticated: Type.Boolean(),
  user: Type.Union([Type.String(), Type.Null()]),
});

export const LoginRoute = {
  description: "Sign in with the configured single user",
  tags: ["auth"],
  body: LoginBody,
  response: {
    200: LoginResponse,
    400: ErrorResponse,
    401: ErrorResponse,
    429: ErrorResponse,
  },
} satisfies FastifySchema;

export const LogoutRoute = {
  description: "Clear the session cookie",
  tags: ["auth"],
  response: { 204: LogoutResponse },
} satisfies FastifySchema;

export const SessionRoute = {
  description: "Report whether auth is enabled and who is signed in",
  tags: ["auth"],
  response: { 200: SessionResponse },
} satisfies FastifySchema;
